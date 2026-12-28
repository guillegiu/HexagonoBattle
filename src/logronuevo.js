// Aparición de los logros de cuenta recién ganados, al volver a tu isla. Cada dificultad tiene la suya:
//   fácil: el emblema salta de su lugar. medio: cae girando y encastra. difícil: llegan seis pedazos, se cargan y se sellan. secreto: el signo de pregunta tiembla y se rompe.
//   único (u): el mástil cae clavado en la isla, alguien llega y lo toma; ahí se despliega la bandera. Todo en blanco y negro.
//   más allá (m): un punto de luz abre el túnel de adentro hacia afuera, y al final la luz rompe el marco y sale en ondas hexagonales. Sin texto: solo el nombre.
// Hasta MAXIMO van de a uno, y abajo quedan los que ya salieron; si son más, se ven todos juntos en una sola pantalla. Se sigue con el botón, tocando la pantalla o con Escape.
import './logronuevo.css';
import { nivelDe } from './juego/logroscuenta.js';
import { emblema, misterio, vacio } from './emblemas.js';

const MAXIMO = 4;
// Cuánto pasa hasta el golpe, en milisegundos. El CSS lo recibe en --t.
const CAE = { 1: 480, 2: 780, 3: 2200, s: 2300, u: 2500, m: 3000 }, CUANTAS = { 1: 6, 2: 12, 3: 24, s: 24, u: 24, m: 30 };
const tipoDe = l => (l.id === 'masalla' ? 'm' : l.unico ? 'u' : l.secreto ? 's' : l.dif);
// El medallón cortado en seis, del centro a cada par de puntas.
const punta = k => { const a = (k * 60 - 90) * Math.PI / 180; return `${(50 + Math.cos(a) * 110).toFixed(1)}% ${(50 + Math.sin(a) * 110).toFixed(1)}%`; };
const gajos = svg => Array.from({ length: 6 }, (_, k) => { const a = (k * 60 - 60) * Math.PI / 180; return `<i style="--k:${k};--x:${Math.cos(a).toFixed(3)};--y:${Math.sin(a).toFixed(3)};clip-path:polygon(50% 50%, ${punta(k)}, ${punta(k + 1)})">${svg}</i>`; }).join('');
const esquirlas = n => Array.from({ length: n }, (_, i) => `<i style="--g:${i * 360 / n + (i % 2) * 11}deg;--l:${i % 3 ? 1 : 1.45};--e:${0.7 + (i % 4) * 0.22}"></i>`).join('');

// lista: [{ id, nombre, texto, dif }]. carga(tipo): al empezar las que tienen suspenso. golpe(tipo): justo cuando el emblema queda puesto. tipo: 1, 2, 3, 's', 'u' o 'm'. Devuelve una promesa que se cumple al cerrar.
export function mostrarLogros(raiz, lista, { carga = () => {}, golpe = () => {} } = {}) {
  return new Promise(ok => {
    document.getElementById('logronuevo')?.remove();
    const el = document.createElement('div'), vuelve = document.activeElement; let i = -1, reloj = 0, listo = false;
    el.id = 'logronuevo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'nlnombre');
    raiz.append(el);
    const cerrar = () => {
      if (resto.length && !el.classList.contains('varios')) { lista = resto; delete el.dataset.tipo; return todos(); }
      clearTimeout(reloj); removeEventListener('keydown', tecla, true); el.classList.add('sale'); setTimeout(() => el.remove(), 260); if (vuelve && vuelve.isConnected) vuelve.focus({ preventScroll: true }); ok(); };
    // Si son muchos van juntos, pero el único tiene antes su propio momento.
    const unico = lista.filter(l => l.unico), resto = lista.length > MAXIMO ? lista.filter(l => !l.unico) : [];
    if (resto.length && unico.length) lista = unico;
    const todos = () => {
      listo = false;
      el.classList.add('varios'); i = lista.length;
      el.innerHTML = `<div class="nlcaja"><div class="nltexto"><h2 id="nlnombre">${lista.length} logros nuevos</h2></div><ul class="nltodos" tabindex="0" aria-label="Los logros nuevos">${lista.map((l, j) => `<li style="--d:${Math.min(j, 16) * 70 + 250}ms">${emblema(l.id)}<b>${l.nombre}</b>${l.texto ? `<p>${l.texto}</p>` : ''}</li>`).join('')}</ul><button class="nlsigue">Seguir</button></div>`;
      el.querySelector('button').focus({ preventScroll: true });
      reloj = setTimeout(() => { listo = true; golpe(2); }, 450);
    };
    const sigue = () => {
      if (++i >= lista.length) return cerrar();
      const l = lista[i], ultimo = i === lista.length - 1, tipo = tipoDe(l), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, clase = l.secreto ? 'Logro secreto' : `Logro ${nivelDe(l).toLowerCase()}`; listo = false;
      el.dataset.tipo = tipo; el.style.setProperty('--t', `${CAE[tipo]}ms`); if (!quieto) carga(tipo);
      el.innerHTML = `<div class="nlcaja"><div class="nlpieza">${vacio(false)}<b class="nlluz"></b>${tipo === 3 || tipo === 's' || tipo === 'u' || tipo === 'm' ? '<b class="nlrayos"></b><b class="nlonda"></b><b class="nlonda dos"></b>' : ''}${tipo === 'm' ? '<b class="nlonda nltercera"></b>' : ''}<span class="nlemb">${emblema(l.id)}</span>${tipo === 3 ? `<span class="nlgajos">${gajos(emblema(l.id))}</span>` : tipo === 's' ? `<span class="nlgajos">${gajos(misterio())}</span>` : ''}<span class="nlesq">${esquirlas(CUANTAS[tipo])}</span></div>
        <div class="nltexto">${tipo === 'm' ? '' : `<small>${lista.length > 1 ? `${clase}, ${i + 1} de ${lista.length}` : clase}</small>`}<h2 id="nlnombre">${l.nombre}</h2>${l.texto ? `<p>${l.texto}</p>` : ''}
        ${lista.length > 1 ? `<div class="nlfila">${lista.map((x, j) => (j < i ? emblema(x.id) : j === i ? `<span>${emblema(x.id)}</span>` : vacio(false))).join('')}</div>` : ''}
        <button class="nlsigue">${ultimo ? (resto.length ? `Ver los otros ${resto.length}` : 'Seguir') : 'Ver el siguiente'}</button></div></div>`;
      el.querySelector('button').focus({ preventScroll: true });
      reloj = setTimeout(() => { listo = true; golpe(tipo); }, quieto ? 0 : CAE[tipo]);
    };
    // Un toque de más mientras cae no lo saltea sin querer.
    el.addEventListener('click', ev => { ev.stopPropagation(); if (listo && (!el.classList.contains('varios') || ev.target.closest('.nlsigue'))) sigue(); });
    const tecla = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); if (listo) sigue(); } else if (ev.key === 'Tab') { ev.preventDefault(); el.querySelector('button').focus(); } };
    addEventListener('keydown', tecla, true);
    if (resto.length && !unico.length) todos(); else sigue();
  });
}
