// La ventana de siempre: título y botones quietos, y lo del medio se desplaza si no entra.
// cerrar: [acción, valor] del botón de cerrar y de tocar afuera. null: no se cierra sin responder. id: mientras no cambie, al redibujar se conserva lo bajado y lo escrito.
import './ventana.css';

export const ventana = ({ id, titulo, clase = '', cerrar, arriba = '', cuerpo, pie = '' }) => `<div class="velo" data-a="${cerrar ? cerrar[0] : 'nada'}" data-v="${cerrar ? cerrar[1] : ''}">
  <div class="reglamento ventana ${clase}" data-ventana="${id}" role="dialog" aria-modal="true" aria-label="${titulo.replace(/<[^>]*>/g, '')}" data-a="nada">
    <header><h2>${titulo}</h2>${cerrar ? `<button class="cerrarx" data-a="${cerrar[0]}" data-v="${cerrar[1]}" aria-label="Cerrar">×</button>` : ''}</header>
    ${arriba}<div class="vrollo" tabindex="-1">${cuerpo}</div>${pie ? `<footer>${pie}</footer>` : ''}</div></div>`;

// Polvo de hextorium, la moneda: un montón de polvo dorado con sus destellos.
export const POLVO = '<svg class="hexan" viewBox="0 0 24 24" aria-hidden="true"><path d="M1.500 21c1.200-3.200 3.700-4.300 5.300-6.200C8.700 12.500 10 10.500 12 10.500s3.300 2 5.200 4.300c1.600 1.900 4.100 3 5.300 6.200.3 1-.4 1.700-1.400 1.700H2.900c-1 0-1.700-.7-1.400-1.700z" fill="#d9962a"/><path d="M4.300 20.500c1.400-2.300 3.300-3 4.600-4.700 1.200-1.500 1.900-3 3.100-3 .9 0 .3 1.900-.4 3.300-.9 1.800-3 3.200-3.600 4.400z" fill="#ffe08a"/><path d="M12 1l1 2.700L15.700 5 13 6l-1 2.700L11 6 8.300 5 11 3.700zM19 6.500l.7 1.800 1.800.7-1.800.7-.7 1.800-.7-1.800-1.800-.7 1.800-.7zM5 6.500l.7 1.800 1.800.7-1.800.7L5 11.500l-.7-1.800L2.500 9l1.800-.7z" fill="#ffd36b"/></svg>';
export const polvo = n => `<span class="monto">${POLVO}${n.toLocaleString('es-AR')}<span class="oculto"> de polvo de hextorium</span></span>`;
