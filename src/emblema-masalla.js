// El emblema de "Más allá del hexágono", solo de quien hizo el juego: un túnel de hexágonos que giran hacia una luz, y la luz que se escapa del marco.
// Cada vuelta va en su grupo (p-vuelta, con --v: 0 la de afuera) para abrirlas de a una al aparecer (logronuevo.css).
import { luz } from './emblemas-piezas.js';

const VUELTAS = 8, ACHICA = 0.79, GIRA = 9;
// De la noche de afuera a la luz del centro.
const RAMPA = [[16, 12, 44], [38, 24, 96], [70, 42, 160], [84, 84, 214], [72, 146, 240], [110, 206, 250], [186, 240, 255], [255, 252, 236]];
const color = (k, t) => `rgb(${RAMPA[k].map(c => Math.max(0, Math.min(255, Math.round(c * (1 + t * 0.3) + t * 14)))).join()})`;
const hexagono = (r, giro) => Array.from({ length: 6 }, (_, i) => { const a = (i * 60 - 90 + giro) * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; });
const pts = P => P.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const vuelta = k => {
  const A = hexagono(43 * ACHICA ** k, GIRA * k), B = hexagono(43 * ACHICA ** (k + 1), GIRA * (k + 1)), ultima = k === VUELTAS - 1;
  return `<g class="p-vuelta" style="--v:${k}">${A.map((a, i) => { const j = (i + 1) % 6, c = color(k, luz(a[0] + A[j][0], a[1] + A[j][1])); return `<polygon points="${pts(ultima ? [a, A[j], [0, 0]] : [a, A[j], B[j], B[i]])}" fill="${c}" stroke="${c}" stroke-width=".4"/>`; }).join('')}
    <polygon points="${pts(A)}" fill="none" stroke="rgb(${RAMPA[Math.min(7, k + 3)].join()})" stroke-width="${(1.1 - k * 0.08).toFixed(2)}" stroke-linejoin="round" opacity="${(0.55 + k * 0.05).toFixed(2)}"/></g>`;
};
// Rayos finos desde el centro, que pasan por encima del marco.
const rayo = (g, largo, ancho) => { const a = g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return `<polygon points="${pts([[-s * ancho, c * ancho], [c * largo, s * largo], [s * ancho, -c * ancho], [-c * ancho, -s * ancho]])}"/>`; };
const rayos = () => `<g class="p-rayos" fill="url(#masalla-rayo)">${[-90, -30, 30, 90, 150, 210].map((g, i) => rayo(g, i % 3 ? 47.5 : 50, 2.2)).join('')}${[-60, 0, 60, 120, 180, 240].map(g => rayo(g, 33, 1.3)).join('')}</g>`;
const marco = () => { const A = hexagono(45.5, 0); return `<polygon points="${pts(A)}" fill="#0b0824" stroke="#7fd4ff" stroke-width="2.4" stroke-linejoin="round"/><polygon points="${pts(A)}" fill="none" stroke="#f4fdff" stroke-width="0.9" stroke-linejoin="round"/>`; };
// Los degradados van una sola vez en la página, porque el emblema puede estar repetido. No se esconden con display: none, que en algunos navegadores los apaga.
export const DEGRADADOS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <radialGradient id="masalla-luz"><stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="#eafaff" stop-opacity=".95"/><stop offset=".55" stop-color="#7fd0ff" stop-opacity=".4"/><stop offset="1" stop-color="#6a5cff" stop-opacity="0"/></radialGradient>
  <radialGradient id="masalla-rayo" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="50"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#e6f8ff" stop-opacity=".75"/><stop offset="1" stop-color="#9fe2ff" stop-opacity=".15"/></radialGradient></defs></svg>`;
if (typeof document !== 'undefined') document.body.insertAdjacentHTML('beforeend', DEGRADADOS);
export const dibujarMasAlla = () => `<svg class="emblema masalla" viewBox="-50 -50 100 100" aria-hidden="true">${marco()}${Array.from({ length: VUELTAS }, (_, k) => vuelta(k)).join('')}<circle class="p-luz" r="25" fill="url(#masalla-luz)"/>${rayos()}</svg>`;
