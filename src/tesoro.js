// Tesoros en las partidas: nombres, figuras para la interfaz y la apertura del cofre a pantalla completa.
// Lo pesado (los modelos 3D) se trae recién cuando hace falta.
import './tesoros.css';
import { polvo } from './ventana.js';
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
// Las fotos quedan guardadas en este equipo, así se dibujan una sola vez. Al cambiar los modelos hay que subir FOTOS_DE. Si no se puede guardar, se dibujan de nuevo.
const FOTOS_DE = 1;
let deposito = null;
const abrirDeposito = () => (deposito = deposito || new Promise((si, no) => {
  const p = indexedDB.open('hextorium-fotos', FOTOS_DE);
  p.onupgradeneeded = () => { const b = p.result; for (const n of [...b.objectStoreNames]) b.deleteObjectStore(n); b.createObjectStore('fotos'); };
  p.onsuccess = () => si(p.result); p.onerror = () => no(p.error); p.onblocked = () => no(new Error('ocupado'));
}));
const sacada = k => Promise.race([abrirDeposito().then(b => new Promise((si, no) => { const p = b.transaction('fotos').objectStore('fotos').get(k); p.onsuccess = () => si(p.result || null); p.onerror = () => no(p.error); })), new Promise(si => setTimeout(si, 1500, null))]).catch(() => null);
const guardar = (k, b) => abrirDeposito().then(d => { d.transaction('fotos', 'readwrite').objectStore('fotos').put(b, k); }).catch(() => {});
const fotos = new Map();   // clave -> dirección de la foto, o null mientras se dibuja
const poner = (k, url) => { for (const im of document.querySelectorAll('img[data-fig]')) if (im.dataset.fig === k && !im.classList.contains('lista')) { im.src = url; im.classList.add('lista'); } };
function pedir(tipo, civ, color) {
  const k = `${tipo}|${civ}|${color}`;
  if (fotos.has(k)) return;
  fotos.set(k, null);
  sacada(k).then(ya => ya || traer().then(m => m.retrato(tipo, civ, color)).then(c => new Promise((si, no) => c.toBlob(b => (b ? si(b) : no(new Error('sin foto'))), 'image/png'))).then(b => { guardar(k, b); return b; })).then(b => {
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
// Un cofre de la tienda: los objetos salen de a uno, en 3D, y al final quedan los cinco juntos. Los repetidos se pueden convertir en polvo ahí mismo.
// premios: [{ id, rareza, clase, nombre, tipo, nuevo, polvo, retrato }], del más común al mejor. saldo(): el polvo que hay. otra(): texto para abrir otro, o vacío.
// convertir(ids): lo hace el servidor. Devuelve true si se pidió otro. Si este equipo no puede dibujar en 3D, se ven los retratos.
const LUCES = { raro: 0x5fb4f0, epico: 0xc78bf2, legendario: 0xffb52e };
// El aura de cada objeto: el color de su rareza y cuánto brilla.
const AURAS = { comun: [0xe2d8c2, 0.6], raro: [0x3fa4ff, 0.85], epico: [0xb45cff, 1], legendario: [0xffa61c, 1.15] };
export function abrirPremios({ civ, color, premios, otra, saldo, suena, convertir }) {
  if (abierto) return Promise.resolve(false);
  const { el, vuelve } = tapar(color, 'premios'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, dice = el.querySelector('.cdice');
  return new Promise(si => {
    let a = null, fuera = false, paso = -1, listo = false, ocupado = false, error = '', plano = false;
    const hecho = new Set(), repetidos = () => premios.flatMap((x, i) => (x.nuevo || hecho.has(i) ? [] : [i]));
    const irse = async otro => {
      if (fuera || ocupado) return; fuera = true;
      el.classList.add('sale'); removeEventListener('keydown', tecla, true);
      if (a) await a.salir();
      el.remove(); abierto = null; si(otro);
      if (!otro && vuelve && vuelve.isConnected) vuelve.focus({ preventScroll: true });
    };
    const hueco = i => `<div class="hueco" data-h="${i}">${plano ? premios[i].retrato : ''}</div>`;
    const sello = x => `<em class="sellorareza ${x.rareza}">${x.clase}</em>`;
    const acomodar = () => { if (a) a.sitios(); if (plano) ponerFotos(el, true); };
    // De a uno, en el centro. Los que ya salieron esperan abajo, chiquitos.
    function pintarPaso() {
      const x = premios[paso];
      el.dataset.rareza = x.rareza;
      dice.innerHTML = `<div class="unosolo ${x.rareza}">${hueco(paso)}<div class="cartel3d">${sello(x)}<h2>${x.nombre}</h2><p>${x.tipo}${x.nuevo ? '' : '. <b>Ya lo tenías</b>'}</p></div>
        <div class="pasos"><div class="bandeja" aria-hidden="true">${premios.map((_, i) => `<i class="${i < paso ? 'fue' : i === paso ? 'on' : ''}">${i < paso ? hueco(i) : ''}</i>`).join('')}</div><button class="borde" data-si="sigue">${paso < premios.length - 1 ? 'Siguiente' : 'Ver todo'}</button></div></div>`;
      acomodar();
      dice.querySelector('button').focus({ preventScroll: true });
      suena(x.rareza === 'legendario' ? 'monumento' : x.rareza === 'epico' ? 'cofre-abre' : 'carta', x.rareza === 'comun' ? 0.45 : 0.6);
    }
    // Los cinco juntos.
    function pintarFinal(foco = true) {
      listo = true; delete el.dataset.rareza;
      const rep = repetidos(), suma = rep.reduce((s, i) => s + premios[i].polvo, 0), o = otra();
      dice.innerHTML = `<div class="loscinco">${premios.map((x, i) => `<article class="premio ${x.rareza}${hecho.has(i) ? ' ido' : ''}">${hueco(i)}<b>${x.nombre}</b><small>${x.tipo}</small>${sello(x)}
          ${hecho.has(i) ? `<span class="estado"><span>+${polvo(x.polvo)}</span></span>` : x.nuevo ? '<span class="estado nuevo">Nuevo</span>' : `<button class="conv" data-conv="${i}" ${ocupado ? 'disabled' : ''} aria-label="Convertir ${x.nombre} en ${x.polvo} de polvo de hextorium"><span>Convertir</span><span>+${polvo(x.polvo)}</span></button>`}</article>`).join('')}</div>
        <div class="premiospie">${error ? `<p class="avisosala" role="alert">${error}</p>` : rep.length ? '<p>Los repetidos que no conviertas quedan en tu colección.</p>' : ''}
          <div><span class="tengo" title="Tu polvo de hextorium">${polvo(saldo())}</span>${rep.length > 1 ? `<button class="borde" data-conv="todos" ${ocupado ? 'disabled' : ''}>Convertir los ${rep.length} repetidos, +${polvo(suma)}</button>` : ''}
          ${o ? `<button class="borde" data-si="si">${o}</button>` : ''}<button class="avanzar" data-si="no">${rep.length ? 'Listo' : 'Guardar todo'}</button></div></div>`;
      acomodar();
      if (foco) dice.querySelector('[data-si=no]').focus({ preventScroll: true });
    }
    async function pasarAPolvo(cuales) {
      if (ocupado || !cuales.length) return;
      ocupado = true; error = ''; pintarFinal(false);
      try {
        await convertir(cuales.map(i => premios[i].id));
        for (const i of cuales) { hecho.add(i); if (a) a.deshacer(i, dice.querySelector('.tengo .hexan'), premios[i].polvo); }
        suena('magia', 0.45);
      } catch (e) { error = e.message; }
      ocupado = false; if (!fuera) pintarFinal();
    }
    const seguir = () => { if (paso < premios.length - 1) { paso++; pintarPaso(); } else pintarFinal(); };
    const empezar = () => { if (paso >= 0 || listo || fuera) return; el.classList.add('contado'); if (calmo) pintarFinal(); else seguir(); };
    // Tocar en cualquier lado apura: primero el cofre, después cada objeto.
    const tocar = () => { if (listo) return; if (paso < 0) { if (a) a.saltar(); } else seguir(); };
    const tecla = e => {
      const enBoton = e.target.closest && e.target.closest('#cofreabre button');
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (listo) irse(false); else if (paso < 0) tocar(); else pintarFinal(); }
      else if (['Enter', ' '].includes(e.key)) { e.stopPropagation(); if (!enBoton) { e.preventDefault(); tocar(); } }
      else if (e.key === 'Tab') {
        const bs = [...el.querySelectorAll('button:not(:disabled)')], i = bs.indexOf(document.activeElement);
        e.preventDefault(); if (bs.length) bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus();
      }
    };
    el.addEventListener('click', e => {
      e.stopPropagation(); const b = e.target.closest('button');
      if (!b) return tocar();
      if (b.dataset.conv) pasarAPolvo(b.dataset.conv === 'todos' ? repetidos() : [Number(b.dataset.conv)]);
      else if (b.dataset.si === 'sigue') seguir(); else irse(b.dataset.si === 'si');
    });
    addEventListener('keydown', tecla, true);
    const fallo = err => { console.error(err); plano = true; empezar(); };
    traer().then(m => m.abrirCofre(el, { tipo: 'nada', civ, color, premios: premios.map(x => x.id), auras: premios.map(x => AURAS[x.rareza]), luz: LUCES[premios.at(-1).rareza], suena, cuando: { abre: () => el.classList.add('abierto'), muestra: () => { if (a) empezar(); else setTimeout(empezar, 60); } } }))
      .then(x => { a = x; if (fuera) { if (a) a.salir(); } else el.classList.add('corre'); }, fallo);
  });
}
// fondo: deja ver la partida detrás.
// solo: milisegundos que queda a la vista antes de cerrarse sin que lo toquen. corta(): si devuelve true, se cierra enseguida.
// Devuelve true al cerrarse, o false si este equipo no lo pudo mostrar.
export function abrirTesoro({ tipo, civ, color, suena, solo = 0, corta, espera = 0, fondo = false }) {
  if (abierto) return Promise.resolve(true);
  const rel = tipo === 'monumento', { el, vuelve } = tapar(color, `${fondo ? 'sobremapa' : ''}${rel ? ' relic' : ''}`);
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
