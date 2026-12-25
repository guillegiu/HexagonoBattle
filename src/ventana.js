// La ventana de siempre: título y botones quietos, y lo del medio se desplaza si no entra.
// cerrar: [acción, valor] del botón de cerrar y de tocar afuera. id: mientras no cambie, al redibujar se conserva lo bajado y lo escrito.
import './ventana.css';

export const ventana = ({ id, titulo, clase = '', cerrar, arriba = '', cuerpo, pie = '' }) => `<div class="velo" data-a="${cerrar[0]}" data-v="${cerrar[1]}">
  <div class="reglamento ventana ${clase}" data-ventana="${id}" role="dialog" aria-modal="true" aria-label="${titulo.replace(/<[^>]*>/g, '')}" data-a="nada">
    <header><h2>${titulo}</h2><button class="cerrarx" data-a="${cerrar[0]}" data-v="${cerrar[1]}" aria-label="Cerrar">×</button></header>
    ${arriba}<div class="vrollo" tabindex="-1">${cuerpo}</div>${pie ? `<footer>${pie}</footer>` : ''}</div></div>`;

export const HEXAN = '<svg class="hexan" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l9.6 5.500v11L12 23l-9.600-5.500v-11z" fill="#b87a1c"/><path d="M12 3.200l7.700 4.400v8.800L12 20.800l-7.700-4.400V7.600z" fill="#ffd36b"/><path d="M12 3.200l7.700 4.400L12 12z" fill="#fff0b8"/><path d="M8.600 7.800v8.400M15.400 7.800v8.400M8.600 12h6.800" stroke="#7a4a08" stroke-width="2" stroke-linecap="round"/></svg>';
export const hexans = n => `<span class="monto">${HEXAN}${n.toLocaleString('es-AR')}<span class="oculto"> hexans</span></span>`;
