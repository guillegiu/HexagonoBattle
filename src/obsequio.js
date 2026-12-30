// Un administrador le regala un objeto a alguien: la ventana para elegirlo, y lo que ve quien lo recibe.
import './obsequio.css';
import { OBJETOS, RAREZAS } from './juego/catalogo.js';
import { describir, retratoObjeto, ESTANTES } from './tienda.js';
import { ponerEstante } from './vista/estante.js';
import { ventana } from './ventana.js';

export const FRASE = 'The things I do for love';
const VALE = { legendario: 0, epico: 1, raro: 2, comun: 3 };

// x: { usuario, tiene: [ids], no: [los que están fuera del mercado], estante, objeto }
export function htmlElegirObsequio(x, { bt, esc, ocupado, mensajes }) {
  const tiene = new Set(x.tiene), no = new Set(x.no), va = ESTANTES.find(e => e[0] === x.estante)[2];
  const lista = Object.values(OBJETOS).filter(o => va(o) && !no.has(o.id)).sort((a, b) => tiene.has(a.id) - tiene.has(b.id) || VALE[a.rareza] - VALE[b.rareza]);
  const carta = o => {
    const d = describir(o.id), ya = tiene.has(o.id), es = x.objeto === o.id;
    return `<button class="obj ${o.rareza}${ya ? ' yatiene' : ' mio'}${es ? ' llevo' : ''}" data-a="cuenta" data-v="obselijo:${o.id}" aria-pressed="${es}" ${ya ? 'disabled' : ''} aria-label="${d.nombre}, ${d.tipo}, ${RAREZAS[o.rareza].nombre.toLowerCase()}${ya ? ', ya lo tiene' : ''}">
      <span class="lamina">${retratoObjeto(o.id)}</span><b>${d.nombre}</b><small>${d.tipo}</small><span class="cinta">${ya ? 'Ya lo tiene' : es ? 'Elegido' : RAREZAS[o.rareza].nombre}</span></button>`;
  };
  return ventana({ id: `obsequio-${x.estante}`, titulo: `Regalo para ${esc(x.usuario)}`, clase: 'salon obsequiar', cerrar: ['cuenta', 'soltar'],
    arriba: `<div class="estantes" role="group" aria-label="Qué regalar">${ESTANTES.map(([k, n]) => `<button class="${k === x.estante ? 'on' : ''}" aria-pressed="${k === x.estante}" data-a="cuenta" data-v="obsestante:${k}">${n}</button>`).join('')}</div>`,
    cuerpo: `${mensajes()}<div class="objetos">${lista.map(carta).join('')}</div>`,
    pie: `<div>${bt('obsmandar', ocupado ? 'Mandando' : x.objeto ? `Regalar ${describir(x.objeto).nombre}` : 'Elegí un objeto', 'avanzar', x.objeto && !ocupado ? '' : 'disabled')}</div>` });
}

// Corazones que suben, cada uno a su ritmo.
const CORAZON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.500 2 12 2 8a5.200 5.200 0 0 1 10-2.200A5.200 5.200 0 0 1 22 8c0 4-3 7.500-10 13z" fill="currentColor"/></svg>';
const SUBEN = Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37 + 5) % 100}%;--n:${14 + (i * 7) % 20}px;--d:${7 + (i * 5) % 6}s;--e:-${(i * 2.3) % 12}s;--v:${i % 2 ? 26 : -30}px">${CORAZON}</i>`).join('');

// Lo que ve quien lo recibe, a pantalla completa. Devuelve true si quiere ir a verlo a su colección.
export function mostrarObsequio(id, suena) {
  const d = describir(id), el = document.createElement('div'), vuelve = document.activeElement;
  el.id = 'obsequio'; el.className = d.rareza; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'obsfrase'); el.setAttribute('aria-describedby', 'obsque');
  el.innerHTML = `<div class="obsrayos"></div><div class="obssuben" aria-hidden="true">${SUBEN}</div>
    <div class="obscaja"><p class="obsfrase" id="obsfrase" lang="en">${FRASE}</p><div class="obspieza">${retratoObjeto(id)}</div>
      <div class="obsdice"><p id="obsque">Te regalaron <b>${d.nombre}</b></p><small><span>${RAREZAS[d.rareza].nombre}</span>${d.tipo}</small><div><button class="obsver">Verlo en mi colección</button><button class="obscerrar">Cerrar</button></div></div></div>`;
  document.body.append(el); ponerEstante(el);
  suena('magia', 0.45); setTimeout(() => { if (el.isConnected) suena('aviso'); }, 650);
  const botones = [...el.querySelectorAll('button')]; botones[0].focus({ preventScroll: true });
  return new Promise(si => {
    const salir = ver => {
      removeEventListener('keydown', tecla, true); el.classList.add('sale'); setTimeout(() => el.remove(), 260);
      if (!ver && vuelve && vuelve.isConnected) vuelve.focus({ preventScroll: true });
      si(ver);
    };
    const tecla = ev => {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); salir(false); }
      else if (ev.key === 'Tab') { ev.preventDefault(); botones[document.activeElement === botones[0] ? 1 : 0].focus(); }
    };
    addEventListener('keydown', tecla, true);
    el.addEventListener('click', ev => { ev.stopPropagation(); const b = ev.target.closest('button'); if (b) salir(b === botones[0]); });
  });
}
