// Caritas de cada imperio, propuestas en Assets: las mismas de "Avisar" con la cara y el tocado de cada uno.
// Dibujo de 100x100: la cara va centrada en (50, 58). Cada imperio pone lo que va detrás, su cara y lo que va delante.
import { CARITAS } from './juego/consts.js';

// Expresiones de prueba: se ven solo en Assets. Para que entren al juego hay que pasarlas a CARITAS, y ahí suman un objeto por imperio.
export const CARITAS_PRUEBA = { pide: 'Pidiendo', sonrie: 'Sonriendo', guino: 'Guiñando' };

const T = '#3a2209';
const linea = (d, w = 4, c = T) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const forma = (d, c, w = 2.4) => `<path d="${d}" fill="${c}" stroke="${T}" stroke-width="${w}" stroke-linejoin="round"/>`;
const bola = (x, y, r, c, w = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${w ? ` stroke="${T}" stroke-width="${w}"` : ''}/>`;
const espejo = s => s + `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
const gota = (x, y, c = '#4fb4f0', k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path class="gota" d="M0-9C-5-2-7 1-7 5a7 7 0 0 0 14 0c0-4-2-7-7-14z" fill="${c}" stroke="${T}" stroke-width="1.6"/></g>`;

const OVALO = 'M50 30c18 0 28 12 28 28 0 17-12 30-28 30S22 75 22 58c0-16 10-28 28-28z';

// Ojos y cejas. iris: color de los ojos.
const ojos = {
  enojo: iris => espejo(`<ellipse cx="38" cy="57" rx="7" ry="6" fill="#fff" stroke="${T}" stroke-width="2"/>${bola(39.5, 58, 3.4, iris, 0)}${linea('M27 46l17 7', 5)}`),
  risa: () => espejo(linea('M29 58c3-9 13-9 16 0', 4.4)),
  triste: iris => espejo(`<ellipse cx="38" cy="58" rx="7.500" ry="8" fill="#fff" stroke="${T}" stroke-width="2"/>${bola(38.5, 59.5, 5, iris, 0)}${bola(36.5, 57, 1.7, '#fff', 0)}${linea('M27 49l14-6', 4)}`),
  // Un ojo grande con la ceja alta y otro entrecerrado.
  confundido: iris => `<ellipse cx="38" cy="57" rx="8.500" ry="9.500" fill="#fff" stroke="${T}" stroke-width="2"/>${bola(39.5, 56, 4.2, iris, 0)}${linea('M27 41c4-4 11-5 16-2', 4)}<ellipse cx="62" cy="59" rx="7" ry="5" fill="#fff" stroke="${T}" stroke-width="2"/>${bola(63, 59, 3.4, iris, 0)}${linea('M55 52l15 1', 4)}`,
  // Párpados caídos y ojeras.
  cansado: iris => espejo(`<ellipse cx="38" cy="59" rx="7.500" ry="6.500" fill="#fff" stroke="${T}" stroke-width="2"/>${bola(38, 61.5, 3.6, iris, 0)}<path d="M30 60a8 8 0 0 1 16 0z" fill="#d98f3c" stroke="${T}" stroke-width="2.4" stroke-linejoin="round"/>${linea('M32 69c3 2.500 8 2.500 11 0', 2.2, '#a5602a')}${linea('M28 48l14-2', 3.6)}`),
  // Ojos enormes y brillosos, con las cejas en súplica.
  pide: iris => espejo(`<ellipse cx="37.500" cy="57" rx="9.500" ry="10" fill="#fff" stroke="${T}" stroke-width="2"/>${bola(38, 57.5, 7.6, iris, 0)}${bola(35, 54, 3, '#fff', 0)}${bola(41, 61, 1.700, '#fff', 0)}${linea('M27 46l14-7', 4)}`),
  sonrie: iris => espejo(`<ellipse cx="38" cy="57" rx="7" ry="8" fill="#fff" stroke="${T}" stroke-width="2"/>${bola(38.5, 57.5, 5, iris, 0)}${bola(36.500, 55, 1.900, '#fff', 0)}${linea('M29 45c4-4 10-4 14-1', 3.6)}`),
  guino: iris => `<ellipse cx="38" cy="57" rx="7" ry="8" fill="#fff" stroke="${T}" stroke-width="2"/>${bola(39.5, 57.5, 5, iris, 0)}${bola(37.500, 55, 1.900, '#fff', 0)}${linea('M28 43c4-5 11-5 15-2', 3.6)}${linea('M54 58c4-6 12-6 16 1', 4.6)}`,
};
const SONRISA = `${forma('M35 68c10 4 20 4 30 0-1 11-7 16-15 16s-14-5-15-16z', '#6b1f16', 2.6)}<path d="M37 70c9 3 17 3 26 0l-1 4.500c-8 2-16 2-24 0z" fill="#fff"/>`;
const bocas = {
  enojo: () => `<rect x="37" y="71" width="26" height="9.500" rx="4" fill="#fff" stroke="${T}" stroke-width="2.6"/>${linea('M43.500 71.500v8.500M50 71.500v8.500M56.500 71.500v8.500M38 75.800h24', 1.5)}`,
  risa: () => `${forma('M32 65h36c0 13-8 20-18 20s-18-7-18-20z', '#6b1f16')}<path d="M34.500 66.500h31v4.500h-31z" fill="#fff"/><path d="M40 80c4-6 16-6 20 0-3 2.600-6 3.700-10 3.700S43 82.600 40 80z" fill="#f0563f"/>`,
  triste: () => linea('M38 80c5-8 19-8 24 0', 4.4),
  confundido: () => linea('M37 77c4-5 8-5 12-1s9 3 13-2', 4.4),
  pide: () => linea('M45 75c3-3 7-3 10 0', 4),
  sonrie: () => SONRISA,
  guino: () => linea('M37 73c6 7 18 8 27-3', 4.4) + linea('M62 67l4 4', 3.2),
  cansado: () => `<ellipse cx="50" cy="78" rx="7" ry="5.500" fill="#6b1f16" stroke="${T}" stroke-width="2.6"/>`,
};
const llanto = { enojo: '', risa: gota(20, 62, '#4fb4f0', 0.85) + gota(80, 62, '#4fb4f0', 0.85), triste: gota(66, 74), cansado: gota(74, 47, '#4fb4f0', 0.9), confundido: '' };
// Las manos juntas de quien pide, en el color de su piel.
const manos = c => `<g class="manos">${espejo(forma('M50 79c-3 0-4 2-5 5l-3 9-6 5 6 7h8z', c, 2.6) + forma('M36 97l7 8-4 4-8-8z', '#c9502a', 2.2))}${linea('M50 81v24', 2)}</g>`;
const MANO = { orcos: '#86b83e', muertos: '#efe8d2', elfos: '#ffe0b8' };
// La pregunta va adelante de todo, para que no la tape ningún tocado.
const PREGUNTA = `<g class="duda">${linea('M77 12c1-8 15-8 15 1 0 6-7 6-7 12', 8)}${bola(85, 34, 4.6, T, 0)}${linea('M77 12c1-8 15-8 15 1 0 6-7 6-7 12', 4, '#ffffff')}${bola(85, 34, 2.8, '#ffffff', 0)}</g>`;

const persona = (piel, iris, cara = OVALO) => x => `${forma(cara, piel[x === 'enojo' ? 1 : 0], 3)}${x === 'enojo' ? '' : `<ellipse cx="29" cy="69" rx="4.500" ry="3" fill="#f0703a" opacity="0.45"/><ellipse cx="71" cy="69" rx="4.500" ry="3" fill="#f0703a" opacity="0.45"/>`}${ojos[x](iris)}${bocas[x]()}${llanto[x] || ''}`;
const HUMANA = ['#ffcf3a', '#f27a3c'];

const DIBUJOS = {
  // Nemes a rayas, cobra en la frente, ojos delineados y barba postiza.
  egipto: {
    tras: () => forma('M50 9C27 9 17 24 15 46L5 86c8 6 17 7 25 4l6-20h28l6 20c8 3 17 2 25-4L85 46C83 24 73 9 50 9z', '#f0b92e', 3)
      + espejo(linea('M14 52l13 3M12 61l13 3M10 70l14 3M8 79l16 3', 4.6, '#2b62c4')),
    cara: x => persona(HUMANA, '#2a1a08')(x) + (x === 'risa' ? '' : espejo(linea('M30 59l-7 3', 3.4))),
    delante: () => forma('M20 47C21 24 34 13 50 13s29 11 30 34c-8-9-18-12-30-12s-22 3-30 12z', '#f0b92e', 2.6)
      + linea('M33 19c-5 5-8 12-9 20M43 15c-3 6-5 13-6 21M57 15c3 6 5 13 6 21M67 19c5 5 8 12 9 20', 4, '#2b62c4')
      + forma('M20 47c8-9 18-12 30-12s22 3 30 12l1-6c-9-9-19-12-31-12s-22 3-31 12z', '#ffe07a', 2)
      + forma('M50 34c-7-3-9-10-6-16 2-5 10-5 12 0 3 6 1 13-6 16z', '#1fa88a', 2.2) + bola(47.4, 19.500, 1.3, '#fff', 0) + bola(52.6, 19.500, 1.3, '#fff', 0)
      + forma('M44 85c4 2 8 2 12 0l1.500 13c-5 3-10 3-15 0z', '#f0b92e', 2.2) + linea('M45 90h10M44.500 95h11', 2.2, '#2b62c4'),
  },
  // Casco con cresta roja y carrilleras.
  roma: {
    tras: () => forma('M50 1C28 1 14 14 11 36l11 3C24 24 34 14 50 14s26 10 28 25l11-3C86 14 72 1 50 1z', '#d3342a', 3)
      + linea('M20 32l-5-3M23 24l-5-5M29 17l-4-6M36 12l-3-7M45 9.500L44 3M55 9.500L56 3M64 12l3-7M71 17l4-6M77 24l5-5M80 32l5-3', 2, '#8c1712'),
    cara: persona(HUMANA, '#2a1a08'),
    delante: () => forma('M20 47C20 24 32 12 50 12s30 12 30 35c-9-6-19-8-30-8s-21 2-30 8z', '#cfd6dd', 3)
      + linea('M31 24c4-5 9-7 14-8', 3, '#ffffff')
      + forma('M17 48c10-9 21-12 33-12s23 3 33 12l-1 6c-10-8-20-11-32-11S28 46 18 54z', '#e0b040', 2.4)
      + forma('M50 18l7 9-7 9-7-9z', '#e0b040', 2.2)
      + espejo(forma('M18 52c-1 16 2 27 12 35 4-5 4-10 1-15-3-6-3-12-4-18z', '#cfd6dd', 2.6) + bola(24, 64, 1.8, '#e0b040', 1.2)),
  },
  // Casco de general con penacho y dos plumas de faisán, y faldones de escamas.
  china: {
    tras: () => espejo(linea('M46 14C40-2 22-2 8 12', 5.4) + linea('M46 14C40-2 22-2 8 12', 2.8, '#e8b870') + linea('M35 3l1 4M25 2l1 4.500M16 5l2 4', 1.8))
      + forma('M22 40c-8 14-10 30-8 44 8 5 15 5 21 2l2-46z', '#5d6772', 2.8) + forma('M78 40c8 14 10 30 8 44-8 5-15 5-21 2l-2-46z', '#5d6772', 2.8)
      + espejo(linea('M17 58h12M15 67h13M14 76h14', 2, '#2f363d') + linea('M14.500 84c7 4 13 4 19 1.500', 3.4, '#d3342a')),
    cara: persona(HUMANA, '#2a1a08'),
    delante: () => forma('M20 47C20 26 33 15 50 15s30 11 30 32c-9-7-19-9-30-9s-21 2-30 9z', '#7a8794', 3) + linea('M36 20c-5 5-7 11-8 18M64 20c5 5 7 11 8 18', 2, '#4a545e')
      + forma('M50 15c-9-3-10-9-6-14 1 4 4 3 6 0 2 3 5 4 6 0 4 5 3 11-6 14z', '#d3342a', 2.2)
      + forma('M17 49c4-3 6-5 7-10 8 1 12-2 15-6 4 4 7 5 11 5s7-1 11-5c3 4 7 7 15 6 1 5 3 7 7 10-10-3-21-5-33-5s-23 2-33 5z', '#f0b92e', 2.4)
      + bola(50, 29, 5.500, '#1fa88a', 2.2) + bola(48.4, 27.4, 1.5, '#c8fff0', 0),
  },
  // Gran penacho de plumas, vincha de jade y orejeras.
  maya: {
    tras: () => [-78, -62, -46, -31, -15, 0, 15, 31, 46, 62, 78].map((a, i) => `<g transform="rotate(${a} 50 50)">${forma('M50 1c7 9 8 22 4 38h-8C42 23 43 10 50 1z', ['#18a08c', '#1fc07a', '#d3342a'][i % 3], 2.2)}${linea('M50 8v26', 1.5, 'rgba(255,255,255,0.55)')}</g>`).join(''),
    cara: persona(HUMANA, '#2a1a08'),
    delante: () => forma('M22 45c2-12 13-20 28-20s26 8 28 20c-8-5-17-7-28-7s-20 2-28 7z', '#f0b92e', 2.8)
      + `<path d="M28 38l3-6 6-2-2 7zM72 38l-3-6-6-2 2 7z" fill="#1fa88a" stroke="${T}" stroke-width="1.6"/>`
      + forma('M41 19h18v17l-9 5-9-5z', '#1fa88a', 2.6) + forma('M46 23h8v8h-8z', '#f0b92e', 1.8)
      + espejo(bola(19, 64, 7, '#1fa88a', 2.6) + bola(19, 64, 3, '#f0b92e', 1.6) + forma('M16 72h6l-1 10h-4z', '#f0b92e', 1.8)),
  },
  // Turbante cruzado con joya y pluma, y aros dorados.
  india: {
    tras: () => forma('M54 20c-2-9 2-17 11-20 5 7 4 15-5 21z', '#1f9ab0', 2.2) + linea('M58 19c1-6 3-10 6-14', 1.5, '#c8f4ff') + espejo(`<circle cx="19" cy="72" r="6" fill="none" stroke="${T}" stroke-width="5"/><circle cx="19" cy="72" r="6" fill="none" stroke="#f0b92e" stroke-width="2.6"/>`),
    cara: x => persona(HUMANA, '#2a1a08')(x) + (x === 'enojo' ? '' : bola(50, 50, 2.4, '#c02a55', 0)),
    delante: () => forma('M15 45C11 24 27 10 50 10s39 14 35 35c-9-3-20-4-35-4s-26 1-35 4z', '#c23a92', 3)
      + forma('M15 45c2-9 18-20 37-33 11 1 20 5 26 12-19 6-40 12-52 19-4 0-8 1-11 2z', '#e060b4', 2.4) + linea('M24 40c10-9 24-15 42-22', 2, '#a02878')
      + forma('M85 45c0-7-8-15-20-22-6 2-9 4-13 6 10 4 18 9 23 15 4 0 7 0 10 1z', '#e060b4', 2.4)
      + forma('M50 18l8 10-8 11-8-11z', '#f0b92e', 2.4) + bola(50, 28.500, 4, '#d3342a', 1.6) + bola(48.800, 27.200, 1.2, '#ffd0c8', 0),
  },
  // Piel verde, orejas en punta, colmillos, cuernos y rodete.
  orcos: {
    tras: () => forma('M42 20C36 9 42 1 50 1s14 8 8 19z', '#2a221c', 2.4) + linea('M43 14h14', 4, '#c9502a')
      + espejo(forma('M25 52C15 46 7 46 1 50c4 9 12 15 24 15z', '#6f9e33', 2.6) + linea('M20 57c-4-3-8-4-12-4', 2, '#4a6d1f')),
    cara: x => forma('M50 29c19 0 29 11 29 27 0 6-2 10 0 15 0 12-14 18-29 18s-29-6-29-18c2-5 0-9 0-15 0-16 10-27 29-27z', x === 'enojo' ? '#a3a52f' : '#86b83e', 3)
      + ojos[x](x === 'enojo' ? '#d3241a' : '#5a2a08') + linea('M46 66l2 2M54 66l-2 2', 2.6, '#4a6d1f') + bocas[x]()
      + espejo(forma(x === 'risa' ? 'M35 83c-3-5-3-11 0-16 3 4 5 9 5 14z' : 'M34 80c-3-4-3-10-1-14 4 3 6 8 6 12z', '#fff6da', 2.2)) + (llanto[x] || ''),
    delante: () => forma('M21 47c0-14 12-21 29-21s29 7 29 21c-8-5-18-7-29-7s-21 2-29 7z', '#5a4636', 2.8)
      + espejo(forma('M29 34C16 34 8 25 9 10c6 8 14 11 25 12z', '#f3e6c4', 2.6) + linea('M20 29l4-5M14 23l4-3', 1.8, '#a8946a') + bola(32, 39, 1.900, '#c8ccd0', 1.2))
      + forma('M50 27l5 6-5 9-5-9z', '#c8ccd0', 2),
  },
  // Calavera con corona oxidada y capucha. Los ojos son fuego verde y las lágrimas también.
  muertos: {
    tras: () => forma('M50 6C24 6 10 28 10 56c0 18 4 30 10 38h60c6-8 10-20 10-38C90 28 76 6 50 6z', '#5b4a86', 3) + forma('M50 18C32 18 21 34 21 56c0 16 4 28 10 36h38c6-8 10-20 10-36 0-22-11-38-29-38z', '#15121d', 0),
    cara: x => {
      const c = x === 'enojo' ? '#f0d2b8' : '#efe8d2', f = x === 'enojo' ? '#ff5a2a' : '#3ff0a0';
      const hueco = (alto, s = '') => espejo(`<ellipse cx="38" cy="56" rx="8.500" ry="${alto}" fill="#17131f" stroke="${T}" stroke-width="2"/>${s}`);
      const llama = `<path class="fuego" d="M38 47c5 5 6 8 5 12a5 5 0 0 1-10 0c0-3 3-5 5-12z" fill="${f}"/><circle cx="38" cy="59" r="2" fill="#fff"/>`;
      const vivo = `${bola(38, 57, 4.800, f, 0)}${bola(36.300, 55, 1.700, '#fff', 0)}`;
      const ojo = { pide: hueco(10.500, `${bola(38, 57, 6.800, f, 0)}${bola(35.500, 54, 2.600, '#fff', 0)}${bola(40.500, 60.500, 1.500, '#fff', 0)}`) + espejo(linea('M27 45l14-7', 4)), sonrie: hueco(9, vivo) + espejo(linea('M29 43c4-4 10-4 14-1', 3.6)), guino: `<ellipse cx="38" cy="56" rx="8.500" ry="9" fill="#17131f" stroke="${T}" stroke-width="2"/>${vivo}${linea('M28 42c4-5 11-5 15-2', 3.6)}${linea('M53 58c4-7 14-7 18 1', 5.500, '#17131f')}`, enojo: hueco(8, llama) + espejo(linea('M27 44l18 8', 5)), risa: espejo(linea('M29 58c3-10 15-10 18 0', 5.500, '#17131f') + linea('M32 56c3-5 9-5 12 0', 1.8, f)), confundido: `<ellipse cx="38" cy="55" rx="8.500" ry="10" fill="#17131f" stroke="${T}" stroke-width="2"/>${bola(39, 55, 4.400, f, 0)}<ellipse cx="62" cy="58" rx="8" ry="5" fill="#17131f" stroke="${T}" stroke-width="2"/>${bola(62, 58, 3, f, 0)}${linea('M28 41c4-4 11-5 16-2', 4)}${linea('M55 50l15 1', 4)}`, cansado: hueco(8.500, `${bola(38, 60, 3.400, f, 0)}<path d="M29 57a9 8.500 0 0 1 18 0z" fill="${c}" stroke="${T}" stroke-width="2.2"/>`), triste: hueco(9.500, `${bola(38, 58, 4.600, f, 0)}${bola(36.500, 56, 1.600, '#fff', 0)}`) + espejo(linea('M27 46l14-6', 4)) }[x];
      const dientes = y => `<rect x="37" y="${y}" width="26" height="9" rx="2" fill="#fffaea" stroke="${T}" stroke-width="2.2"/>${linea(`M42.200 ${y}v9M47.400 ${y}v9M52.600 ${y}v9M57.800 ${y}v9`, 1.6)}`;
      // Al reírse se le cae la mandíbula.
      const boca = { pide: linea('M44 78c4-4 8-4 12 0', 4), sonrie: `${forma('M34 72c10 4 22 4 32 0-1 12-7 17-16 17s-15-5-16-17z', '#fffaea', 2.6)}${linea('M36 80c9 3 19 3 28 0M42 75v12M50 76v12M58 75v12', 1.6)}`, guino: linea('M36 77c7 7 19 8 28-3', 4) + linea('M43 78v5M50 80v5M57 78v5', 1.8), enojo: dientes(74) + linea('M37 78.500h26', 1.8), risa: `<path d="M36 74h28v13H36z" fill="#17131f"/>${dientes(70)}<g class="mandibula">${forma('M32 82h36l-3 13c-9 4-21 4-30 0z', c, 2.6)}${linea('M41 82v5M47 82v5M53 82v5M59 82v5', 1.6)}</g>`, confundido: linea('M37 79c4-5 8-5 12-1s9 3 13-2', 4), cansado: `<ellipse cx="50" cy="79" rx="7" ry="6" fill="#17131f"/>`, triste: linea('M37 81c6-7 20-7 26 0', 4) + linea('M42 75.500l1 5M50 73.500v5M58 75.500l-1 5', 1.8) }[x];
      return forma(x === 'risa' ? 'M50 28c18 0 28 11 28 27 0 9-4 14-10 17v8H32v-8c-6-3-10-8-10-17 0-16 10-27 28-27z' : 'M50 28c18 0 28 11 28 27 0 9-4 14-10 17v14c-5 4-10 5-18 5s-13-1-18-5V72c-6-3-10-8-10-17 0-16 10-27 28-27z', c, 3)
        + ojo + forma('M50 63l-3.500 6h7z', '#17131f', 0) + boca + linea('M68 36l-4 5 4 4', 2) + ({ enojo: '', risa: gota(17, 60, '#3ff0a0', 0.8) + gota(83, 60, '#3ff0a0', 0.8), triste: gota(68, 75, '#3ff0a0'), confundido: '', cansado: gota(74, 48, '#3ff0a0', 0.9) }[x] || '');
    },
    delante: () => forma('M23 38l-4-22 12 8 7-14 12 12 12-12 7 14 12-8-4 22c-8-5-17-7-27-7s-19 2-27 7z', '#a8813c', 2.8) + linea('M26 33c7-4 15-6 24-6s17 2 24 6', 2, '#5e4420')
      + bola(50, 28, 3.800, '#3ff0a0', 1.8) + bola(35, 30, 2.4, '#3ff0a0', 1.4) + bola(65, 30, 2.4, '#3ff0a0', 1.4),
  },
  // Pelo largo, tiara de hojas y orejas que acompañan el ánimo.
  elfos: {
    tras: x => forma('M50 9C27 9 15 25 15 48c0 18-3 30-7 40 8 5 17 5 24 1h36c7 4 16 4 24-1-4-10-7-22-7-40C85 25 73 9 50 9z', '#f4e3a0', 3) + espejo(linea('M20 60c0 10-2 18-4 25M27 72c0 6-1 11-2 15', 2, '#c9ae5a'))
      + espejo(`<g transform="rotate(${{ enojo: 26, risa: 6, triste: -20, confundido: 14, cansado: -26, pide: -16, sonrie: 8, guino: 12 }[x]} 25 60)">${forma('M27 51C18 47 6 40-2 30c0 16 8 30 27 38z', x === 'enojo' ? '#f59a72' : '#ffe0b8', 2.6)}${linea('M22 58C15 54 9 48 5 42', 2, '#d98a68')}</g>`),
    cara: persona(['#ffe0b8', '#f59a72'], '#1f8a5a', 'M50 30c18 0 27 12 27 27 0 15-13 32-27 32S23 72 23 57c0-15 9-27 27-27z'),
    delante: () => forma('M21 50C20 27 33 14 50 14s30 13 29 36c-5-9-14-16-27-19-9 4-22 8-31 19z', '#f4e3a0', 2.8) + linea('M50 15c-1 6 0 11 2 16M36 21c-4 5-7 11-8 18M66 21c4 5 6 11 7 18', 1.900, '#c9ae5a')
      + linea('M23 44c8-9 17-13 27-13s19 4 27 13', 3.600) + linea('M23 44c8-9 17-13 27-13s19 4 27 13', 1.800, '#dff3ea')
      + espejo(forma('M38 33c-6-1-9-5-9-10 6 0 9 4 9 10zM29 39c-6 0-9-4-10-9 6 0 9 4 10 9z', '#3fae6a', 1.8)) + forma('M50 22l5 8-5 9-5-9z', '#4fc3e8', 2.2),
  },
};

export const IMPERIOS_CARITAS = Object.keys(DIBUJOS);
export function caritaDe(civ, x) {
  const d = DIBUJOS[civ];
  return `<span class="carita ${x} propia"><svg viewBox="-3 -3 106 106" role="img" aria-label="${CARITAS[x] || CARITAS_PRUEBA[x]}">${d.tras(x)}${d.cara(x)}${d.delante(x)}${x === 'confundido' ? PREGUNTA : x === 'pide' ? manos(MANO[civ] || HUMANA[0]) : ''}</svg></span>`;
}
