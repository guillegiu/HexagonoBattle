// Recorrido para quien entra por primera vez, sobre una isla de práctica: mover la vista, fundar un pueblo, abrir un camino
// y mandar la amenaza. También la ayuda corta de la partida y el cartelito que acompaña al cursor al empezar.

import * as R from './juego/reglas.js';
import { botPreparar } from './juego/bot.js';

const YA = 'imperios-guia';
const dedo = () => matchMedia('(pointer: coarse)').matches;
const espera = ms => new Promise(r => setTimeout(r, ms));
export const guiaVista = () => { try { return !!localStorage.getItem(YA); } catch { return true; } };
const anotarVista = () => { try { localStorage.setItem(YA, 'si'); } catch { /* sin almacenamiento */ } };

// Dibujos: el mouse con la parte que se usa pintada, y los dedos.
const svg = d => `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const MOUSE = '<rect x="11" y="5" width="18" height="29" rx="9"/><path d="M11 17h18M20 5v12"/>';
const DIBUJO = {
  mover: () => (dedo() ? svg('<circle cx="20" cy="20" r="5" fill="currentColor"/><path d="M20 4v7M20 29v7M4 20h7M29 20h7M17 7l3-3 3 3M17 33l3 3 3-3M7 17l-3 3 3 3M33 17l3 3-3 3"/>') : svg(`<path d="M20 5a9 9 0 0 0-9 9v3h9z" fill="currentColor"/>${MOUSE}<path d="M6 21l-3 3 3 3M34 21l3 3-3 3"/>`)),
  girar: () => (dedo() ? svg('<circle cx="14" cy="22" r="4" fill="currentColor"/><circle cx="26" cy="22" r="4" fill="currentColor"/><path d="M7 13a16 16 0 0 1 26 0M33 6v7h-7"/>') : svg(`<path d="M20 5a9 9 0 0 1 9 9v3h-9z" fill="currentColor"/>${MOUSE}<path d="M5 30a18 9 0 0 0 9 7M10 38l4-1-2-4"/>`)),
  acercar: () => (dedo() ? svg('<circle cx="13" cy="27" r="4" fill="currentColor"/><circle cx="27" cy="13" r="4" fill="currentColor"/><path d="M9 31l-5 5M4 31v5h5M31 9l5-5M31 4h5v5"/>') : svg(`${MOUSE}<rect x="17.5" y="9" width="5" height="9" rx="2.5" fill="currentColor"/><path d="M34 12V6M31.5 8.5L34 6l2.5 2.5M34 28v6M31.5 31.5L34 34l2.5-2.5"/>`)),
  pueblo: () => svg('<path d="M6 35V19l9-8 9 8v16zM24 35V24h10v11zM12 35v-8h6v8"/>'),
  camino: () => svg('<path d="M12 36l4-32M28 36L24 4M20 8v4M20 18v4M20 28v4"/>'),
  amenaza: () => svg('<path d="M20 4c-8 0-13 5-13 12 0 5 2 8 5 10v6h16v-6c3-2 5-5 5-10 0-7-5-12-13-12zM17 32v-4M23 32v-4"/><circle cx="14.5" cy="17" r="3" fill="currentColor"/><circle cx="25.5" cy="17" r="3" fill="currentColor"/>'),
  ganar: () => svg('<path d="M12 6h16v9a8 8 0 0 1-16 0zM12 9H6c0 6 3 9 7 9M28 9h6c0 6-3 9-7 9M20 23v7M13 35h14M16 30h8"/>'),
};
const GESTOS = () => (dedo()
  ? [['mover', 'Mover', 'Arrastrá con un dedo.'], ['girar', 'Girar', 'Arrastrá con dos dedos a la vez.'], ['acercar', 'Acercar', 'Separá o juntá dos dedos.']]
  : [['mover', 'Mover', 'Arrastrá con el botón izquierdo.'], ['girar', 'Girar', 'Arrastrá con el botón derecho.'], ['acercar', 'Acercar', 'Usá la rueda del mouse.']]);
const TECLADO = 'Con el teclado: W A S D mueven, Q y E giran.';

export function crearGuia(raiz, { mundo, sonido, robo, alAbrir, alCerrar }) {
  const el = document.createElement('div');
  el.id = 'guia';
  raiz.appendChild(el);
  let turno = 0, demo = null, paso = -1, hechos = new Set(), donde = null;
  const PASOS = ['Movete por el mapa', 'Fundá tu primer pueblo', 'Abrí tu primer camino', 'Mandá la amenaza', 'Ya podés jugar'];

  function pintar(cuerpo, pie = '') {
    el.innerHTML = `<section class="guiapanel" aria-live="polite">
      <header><div class="guiapuntos" role="img" aria-label="Paso ${paso + 1} de ${PASOS.length}">${PASOS.map((_, i) => `<i class="${i === paso ? 'on' : i < paso ? 'hecho' : ''}"></i>`).join('')}</div>${paso < PASOS.length - 1 ? '<button class="enlace" data-g="salir">Saltar</button>' : ''}</header>
      <h2>${PASOS[paso]}</h2>${cuerpo}${pie ? `<footer>${pie}</footer>` : ''}</section>`;
    el.className = 'visible';
  }

  function pasoVista() {
    paso = 0;
    pintar(`<ul class="gestosguia">${GESTOS().map(([id, n, t]) => `<li class="${hechos.has(id) ? 'hecho' : ''}" data-id="${id}">${DIBUJO[id]()}<span><b>${n}</b>${t}</span><i class="listo" aria-hidden="true">${svg('<path d="M8 21l8 8 16-18" stroke-width="5"/>')}</i></li>`).join('')}</ul>${dedo() ? '' : `<p class="nota">${TECLADO}</p>`}`,
      '<button class="avanzar" data-g="seguir">Seguir</button>');
  }
  function pasoPueblo() {
    paso = 1;
    pintar('<p>Las luces marcan las esquinas libres. Un pueblo cosecha de los tres hexágonos que toca cuando sale su número en los dados: elegí una esquina con números altos en puntitos.</p>');
    mundo.marcar(demo, { vertices: R.sitiosAldea(demo, 0, true) }, async (_, id) => {
      const mio = turno;
      demo.vertices[id].edificio = { dueno: 0, nivel: 1 };
      donde = id;
      poner();
      pintar('<p>Ahí está tu pueblo. Vale un punto, y dos cuando lo conviertas en ciudad.</p>');
      await nacido(mio, 1500);
      if (mio === turno) pasoCamino();
    });
  }
  function pasoCamino() {
    paso = 2;
    pintar('<p>Los caminos salen de tus pueblos y te llevan a la próxima esquina donde fundar. Elegí uno de los bordes marcados.</p>');
    mundo.marcar(demo, { aristas: R.sitiosCamino(demo, 0, donde) }, async (_, id) => {
      const mio = turno;
      demo.aristas[id].dueno = 0;
      poner();
      pintar('<p>Con cinco caminos seguidos podés quedarte con la Mayor Ruta Comercial, que suma dos puntos.</p>');
      await nacido(mio, 2400);
      if (mio === turno) pasoAmenaza();
    });
  }
  function pasoAmenaza() {
    paso = 3;
    const deRival = c => c.vertices.map(v => demo.vertices[v].edificio).find(x => x && x.dueno !== 0);
    pintar(`<p>Cuando en los dados sale un 7, la amenaza se muda. El hexágono que elijas deja de producir y le robás una carta a un rival de ahí.</p><p class="nota">${dedo() ? 'Tocá un hexágono marcado para verlo, y otra vez para mandarla.' : 'Hacé clic en uno de los hexágonos marcados.'}</p>`);
    mundo.marcar(demo, { casillas: demo.casillas.filter(c => c.id !== demo.barbaros && deRival(c)).map(c => c.id) }, async (_, id) => {
      const mio = turno, victima = deRival(demo.casillas[id]).dueno;
      demo.barbaros = id;
      poner();
      pintar('<p>Ese hexágono ya no produce hasta que la amenaza se vaya. Y ahora, tu botín.</p>');
      await espera(2500);
      if (mio !== turno) return;
      robo({ n: 1, ladron: 0, victima, recurso: 'madera' }, demo);
      await espera(3300);
      if (mio === turno) pasoFinal();
    });
  }
  function pasoFinal() {
    paso = 4;
    anotarVista();
    sonido.logro();
    pintar('<p>Tirá los dados, cosechá, construí y cambiá con los demás. Gana quien llega primero a 10 puntos.</p><p class="nota">En la partida, el botón con el signo de pregunta te recuerda todo esto.</p>', '<button class="avanzar" data-g="salir">Elegir mi imperio</button>');
  }
  const poner = () => { mundo.marcar(demo, {}, null); mundo.sincronizar(demo, true); };
  // Se espera a que la pieza termine de aparecer, sin quedarse colgado si la pestaña está oculta.
  async function nacido(mio, minimo) { await espera(minimo); for (const tope = Date.now() + 3500; mio === turno && mundo.naciendo && Date.now() < tope;) await espera(80); }

  el.addEventListener('click', ev => {
    const b = ev.target.closest('[data-g]');
    if (!b) return;
    sonido.clic();
    if (b.dataset.g === 'seguir') pasoPueblo(); else api.cerrar();
  });
  addEventListener('keydown', ev => { if (ev.key === 'Escape' && api.activa) api.cerrar(); });

  const api = {
    get activa() { return paso >= 0; },
    abrir(civ) {
      turno++;
      hechos = new Set();
      donde = null;
      // Una isla con tres rivales ya instalados y tu lugar vacío. No es una partida: no hay turnos ni reloj.
      demo = R.crearPartida({ civ, bots: 3, todosBots: true });
      R.sortear(demo);
      while (demo.fase === 'preparacion') botPreparar(demo);
      for (const v of demo.vertices) if (v.edificio && v.edificio.dueno === 0) v.edificio = null;
      for (const a of demo.aristas) if (a.dueno === 0) a.dueno = null;
      Object.assign(demo, { fase: 'principal', actual: 0 });
      demo.jugadores[0].nombre = 'Vos';
      alAbrir(demo);
      pasoVista();
    },
    cerrar() {
      if (paso < 0) return;
      turno++; paso = -1; demo = null;
      anotarVista();
      el.className = ''; el.innerHTML = '';
      alCerrar();
    },
    // El mapa avisa cómo se movió la vista: cada forma se tilda sola.
    vista(como) {
      if (paso !== 0 || hechos.has(como)) return;
      hechos.add(como);
      sonido.recurso();
      const li = el.querySelector(`[data-id="${como}"]`);
      if (li) li.classList.add('hecho');
      if (hechos.size < 3) return;
      const mio = turno;
      setTimeout(() => { if (mio === turno && paso === 0) pasoPueblo(); }, 1100);
    },
  };
  return api;
}

// La invitación de la primera vez, sobre la portada.
export const htmlBienvenida = () => `<div class="velo"><div class="reglamento bienvenida" role="dialog" aria-modal="true" aria-label="Primera vez en la isla">
  <h2>¿Primera vez en la isla?</h2>
  <p>En un minuto, sobre un mapa de práctica, aprendés a mover la vista, fundar un pueblo, abrir un camino y mandar la amenaza.</p>
  <footer><button data-a="guiano">Ya sé jugar</button><button class="avanzar" data-a="guia">Empezar el recorrido</button></footer></div></div>`;
export const guiaDescartada = anotarVista;

// Ayuda de la partida: lo mismo, en fichas para leer de un vistazo.
export function htmlAyuda(meta) {
  const ficha = (d, n, t) => `<article>${DIBUJO[d]()}<div><h3>${n}</h3>${t}</div></article>`;
  return `<div class="velo" data-a="ayudajuego" data-v="no"><div class="reglamento ayudajuego" role="dialog" aria-modal="true" aria-label="Cómo se juega" data-a="nada">
    <button class="cerrarx" data-a="ayudajuego" data-v="no" aria-label="Cerrar">×</button><h2>Cómo se juega</h2>
    <div class="fichasayuda">
      ${ficha('mover', 'La vista', `<p>${GESTOS().map(([, n, t]) => `<b>${n}:</b> ${t.toLowerCase()}`).join('<br>')}</p>${dedo() ? '' : `<p>${TECLADO}</p>`}`)}
      ${ficha('ganar', 'Tu turno', `<p>Tirá los dados: cada pueblo que toque ese número cosecha. Después comprá, comerciá o jugá una carta, y terminá el turno. Gana quien llega a ${meta} puntos.</p>`)}
      ${ficha('pueblo', 'Pueblos y ciudades', '<p>Un pueblo vale 1 punto y una ciudad, 2. Entre dos pueblos tiene que quedar al menos una esquina libre, y tenés que llegar con un camino.</p>')}
      ${ficha('camino', 'Caminos', '<p>Salen de tus pueblos o de otro camino tuyo. La cadena más larga, desde 5 seguidos, puede sumarte 2 puntos.</p>')}
      ${ficha('amenaza', 'La amenaza', '<p>Con un 7 o un Caballero la mandás a un hexágono: deja de producir y le robás una carta a un rival de ahí. Con un 7, además, quien tenga más de 7 cartas pierde la mitad.</p>')}
    </div></div></div>`;
}

// Cartelito que sigue al cursor al empezar cada partida. Se va solo, o apenas se mueve la vista.
export function crearPista(raiz, lienzo) {
  const el = document.createElement('div');
  el.id = 'pistacursor';
  el.setAttribute('aria-hidden', 'true');
  raiz.appendChild(el);
  let viva = false, reloj = 0;
  const seguir = ev => {
    if (!viva || ev.pointerType !== 'mouse') return;
    const encima = ev.target === lienzo;
    el.classList.toggle('visible', encima);
    if (!encima) return;
    if (!reloj) reloj = setTimeout(quitar, 7000);
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.transform = `translate(${Math.min(innerWidth - w - 8, ev.clientX + 22)}px, ${ev.clientY + 26 + h > innerHeight ? ev.clientY - h - 14 : ev.clientY + 26}px)`;
  };
  addEventListener('pointermove', seguir);
  function quitar() { viva = false; clearTimeout(reloj); reloj = 0; el.classList.remove('visible'); }
  return {
    quitar,
    mostrar() {
      quitar();
      el.innerHTML = GESTOS().map(([id, n]) => `<span>${DIBUJO[id]()}${n}</span>`).join('');
      el.classList.toggle('fija', dedo());
      viva = true;
      // Con el dedo va quieto, justo arriba de los botones del panel.
      const panel = document.getElementById('panel').getBoundingClientRect();
      if (dedo()) { el.style.transform = ''; el.style.bottom = `${Math.max(12, innerHeight - panel.top + 52)}px`; el.classList.add('visible'); reloj = setTimeout(quitar, 6000); }
    },
  };
}
