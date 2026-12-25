// Tesoros en las partidas: nombres, figuras para la interfaz y la apertura del cofre a pantalla completa.
// Lo pesado (los modelos 3D) se trae recién cuando hace falta.
import './tesoros.css';
import { HEXAN } from './ventana.js';
import { ponerFotos } from './vista/skins.js';
import { CIVS, CARTAS } from './juego/consts.js';

export const QUE = {
  explorador: { nombre: 'Caballero', clase: 'Guerrero' },
  monumento: { nombre: 'Reliquia', clase: 'Reliquia' },
  carreteras: { nombre: 'Carreteras', clase: 'Artefacto' },
  invento: { nombre: 'Invento', clase: 'Artefacto' },
  monopolio: { nombre: 'Monopolio', clase: 'Artefacto' },
};
// Cada imperio tiene su propia reliquia, con nombre.
export const RELIQUIAS = { egipto: 'La Esfinge dorada', roma: 'El Gran Coliseo', china: 'La Pagoda de jade', maya: 'El Templo escalonado', india: 'El Palacio blanco', orcos: 'La Torre de colmillos', muertos: 'La Ciudadela maldita', elfos: 'El Árbol eterno' };
export const nombreTesoro = (t, civ) => (t === 'monumento' ? RELIQUIAS[civ] : QUE[t].nombre);
export const claseTesoro = (t, civ) => (t === 'explorador' ? `Guerrero de ${CIVS[civ].nombre}` : t === 'monumento' ? `Reliquia de ${CIVS[civ].nombre}` : QUE[t].clase);

let modulo = null;
const traer = () => (modulo = modulo || import('./vista/tesoros.js').catch(err => { modulo = null; throw err; }));

// ---------- Figuras quietas: una foto de cada pieza, compartida por toda la interfaz.
const NADA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const fotos = new Map();   // clave -> dirección de la foto, o null mientras se dibuja
const poner = (k, url) => { for (const im of document.querySelectorAll('img[data-fig]')) if (im.dataset.fig === k && !im.classList.contains('lista')) { im.src = url; im.classList.add('lista'); } };
function pedir(tipo, civ, color) {
  const k = `${tipo}|${civ}|${color}`;
  if (fotos.has(k)) return;
  fotos.set(k, null);
  traer().then(m => m.retrato(tipo, civ, color)).then(c => new Promise((si, no) => c.toBlob(b => (b ? si(b) : no(new Error('sin foto'))), 'image/png'))).then(b => {
    const url = URL.createObjectURL(b); fotos.set(k, url); poner(k, url); setTimeout(poner, 1500, k, url);
  }, err => { console.error(err); setTimeout(() => { if (!fotos.get(k)) fotos.delete(k); }, 20000); });
}
// <img> de una figura. Mientras no está, o si el equipo no puede dibujarla, se ve lo que tenga justo antes en el HTML.
export function figura(tipo, civ, color) {
  const k = `${tipo}|${civ}|${color}`, url = fotos.get(k);
  if (!url) pedir(tipo, civ, color);
  return `<img class="tesimg${url ? ' lista' : ''}" data-fig="${k}" src="${url || NADA}" alt="" draggable="false">`;
}
// Deja listo lo propio al empezar, de a poco, para que el primer cofre y la mano no esperen.
export function prepararTesoros(civ, color) {
  const f = () => ['cofre', 'explorador', 'monumento', 'carreteras', 'invento', 'monopolio'].forEach(t => pedir(t, civ, color));
  if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 4000 }); else setTimeout(f, 1500);
}
// Enciende los <canvas data-tesoro="tipo|civ" data-gira> de "raiz": la pieza viva, girando.
export function encender(raiz, color) {
  if (raiz.querySelector('canvas[data-tesoro]')) traer().then(m => { if (raiz.isConnected) m.pintarTesoros(raiz, color); }, console.error);
}

// ---------- El cofre a pantalla completa
let abierto = null;
function tapar(color, clase) {
  const el = document.createElement('div'), vuelve = document.activeElement;
  abierto = el; el.id = 'cofreabre'; el.className = clase; el.style.setProperty('--c', color);
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Abriendo un tesoro');
  el.innerHTML = '<div class="crayos"></div><p class="cespera">Trayendo el cofre…</p><div class="cdice" aria-live="polite"></div>';
  document.body.append(el);
  return { el, vuelve };
}
// Un cofre de la tienda: se abre y las cartas se dan vuelta de a una, de la más común a la mejor.
// cartas: [{ rareza, html }]. otra: texto del botón para abrir otro, o vacío. Devuelve true si se pidió otro.
// Si este equipo no puede dibujar el cofre, se muestran las cartas igual.
const LUCES = { raro: 0x5fb4f0, epico: 0xc78bf2, legendario: 0xffb52e };
export function abrirPremios({ civ, color, cartas, otra, saldo, suena }) {
  if (abierto) return Promise.resolve(false);
  const { el, vuelve } = tapar(color, 'premios'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Las fotos se van sacando mientras el cofre se abre.
  el.insertAdjacentHTML('beforeend', `<div hidden>${cartas.map(x => x.html).join('')}</div>`);
  ponerFotos(el, true);
  return new Promise(si => {
    let a = null, fuera = false, vistas = 0, reloj = 0, contado = false;
    const irse = async otro => {
      if (fuera) return; fuera = true;
      clearTimeout(reloj); el.classList.add('sale'); removeEventListener('keydown', tecla, true);
      if (a) await a.salir();
      el.remove(); abierto = null; si(otro);
      if (!otro && vuelve && vuelve.isConnected) vuelve.focus({ preventScroll: true });
    };
    const dar = () => {
      const x = el.querySelectorAll('.premiocarta')[vistas];
      if (!x || fuera) return;
      x.classList.add('vista'); x.removeAttribute('aria-hidden');
      const r = cartas[vistas++].rareza;
      suena(r === 'legendario' ? 'monumento' : r === 'epico' ? 'cofre-abre' : 'carta', r === 'comun' ? 0.45 : 0.6);
      if (vistas < cartas.length) { clearTimeout(reloj); reloj = setTimeout(dar, cartas[vistas].rareza === 'legendario' ? 1300 : 620); return; }
      reloj = setTimeout(() => {
        el.querySelector('.premiospie').innerHTML = `${saldo}<button class="avanzar" data-si="no">Guardar todo</button>${otra ? `<button class="borde" data-si="si">${otra}</button>` : ''}`;
        el.querySelector('.premiospie button').focus({ preventScroll: true });
      }, calmo ? 0 : 500);
    };
    const mostrar = () => {
      if (contado || fuera) return; contado = true;
      el.classList.add('contado');
      el.querySelector('.cdice').innerHTML = `<div class="premioslista">${cartas.map(x => `<div class="premiocarta ${x.rareza}" aria-hidden="true"><div><div class="frente">${x.html}</div><div class="dorsoc">${HEXAN}</div></div></div>`).join('')}</div><div class="premiospie" style="min-height:50px"></div>`;
      ponerFotos(el, true);
      if (calmo) while (vistas < cartas.length) dar(); else reloj = setTimeout(dar, 550);
    };
    // Tocar en cualquier lado apura: primero el cofre, después cada carta.
    const tocar = () => { if (!contado) { if (a) a.saltar(); } else if (vistas < cartas.length) dar(); };
    const tecla = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (contado) irse(false); else tocar(); }
      else if (['Enter', ' '].includes(e.key) && !e.target.closest('.premiospie button')) { e.preventDefault(); e.stopPropagation(); tocar(); }
      else if (e.key === 'Tab' && !el.querySelector('.premiospie button')) e.preventDefault();
    };
    el.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-si]'); if (b) irse(b.dataset.si === 'si'); else tocar(); });
    addEventListener('keydown', tecla, true);
    const tope = setTimeout(mostrar, 9000);
    traer().then(m => m.abrirCofre(el, { tipo: 'nada', civ, color, luz: LUCES[cartas.at(-1).rareza], suena, cuando: { abre: () => el.classList.add('abierto'), muestra: () => { clearTimeout(tope); mostrar(); } } }))
      .then(x => { a = x; if (fuera && a) a.salir(); else el.classList.add('corre'); }, err => { console.error(err); clearTimeout(tope); mostrar(); });
  });
}
// solo: milisegundos que queda a la vista antes de cerrarse sin que lo toquen. corta(): si devuelve true, se cierra enseguida.
// Devuelve true al cerrarse, o false si este equipo no lo pudo mostrar.
export function abrirTesoro({ tipo, civ, color, suena, solo = 0, corta, espera = 0 }) {
  if (abierto) return Promise.resolve(true);
  const rel = tipo === 'monumento', { el, vuelve } = tapar(color, rel ? 'relic' : '');
  return new Promise(si => {
    let a = null, fuera = false, reloj = 0, px = 0;
    const irse = async (bien = true) => {
      if (fuera) return; fuera = true;
      clearTimeout(reloj); clearInterval(mira); el.classList.add('sale'); removeEventListener('keydown', tecla, true);
      if (a) await a.salir();
      el.remove(); abierto = null; si(bien);
      if (vuelve && vuelve.isConnected) vuelve.focus({ preventScroll: true });
    };
    const tocar = () => { if (a && !a.dada) a.saltar(); else irse(); };
    const tecla = e => { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); tocar(); } };
    const mira = setInterval(() => { if (corta && corta()) irse(); }, 250);
    el.addEventListener('pointerdown', e => { px = e.clientX; });
    el.addEventListener('click', e => { e.stopPropagation(); if (Math.abs(e.clientX - px) < 10) tocar(); });
    addEventListener('keydown', tecla, true);
    if (espera) reloj = setTimeout(() => { if (!a) irse(false); }, espera);
    traer().then(m => m.abrirCofre(el, { tipo, civ, color, suena, cuando: {
      abre: () => el.classList.add('abierto'),
      muestra: () => {
        el.classList.add('contado');
        el.querySelector('.cdice').innerHTML = `<small>${rel ? 'Encontraste una reliquia' : claseTesoro(tipo, civ)}</small><h2>${nombreTesoro(tipo, civ)}</h2><p>${CARTAS[tipo].texto}</p><p class="tenue">${rel ? 'Queda junto a tus puntos.' : 'Lo podés usar desde tu próximo turno.'}</p><button>${rel ? 'Guardar la reliquia' : 'Guardar'}</button>`;
        el.querySelector('.cdice button').focus({ preventScroll: true });
        if (solo) reloj = setTimeout(irse, solo);
      },
    } })).then(x => { a = x; if (fuera) { if (a) a.salir(); return; } clearTimeout(reloj); el.classList.add('corre'); }, err => { console.error(err); irse(false); });
  });
}
