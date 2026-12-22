// Tema visual del jugador según su imperio: cursor, guarda de los bordes y emblema de las esquinas.
// Todo se dibuja por código (SVG) y se pasa a la hoja de estilos como variables.

const url = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// Cada imperio: tinta de la guarda, metal y empuñadura del cursor, y sus dibujos.
// guarda: un tramo de 40x12 que se repite a lo largo del borde. emblema: un dibujo de 24x24 para las esquinas.
// arma: la forma del cursor, con la punta en (0,0) y el cuerpo hacia abajo.
const TEMAS = {
  egipto: {
    tinta: '#e9c35a', metal: '#f2c84b', mango: '#2d6fd2',
    guarda: '<path d="M0 10h40M2 10l6-8 6 8M16 10l4-5 4 5M26 10l6-8 6 8" /><path d="M8 5.5v0M32 5.5v0" stroke-width="2.4"/>',
    emblema: '<path d="M2 12c4-6 16-6 20 0-4 5-16 5-20 0z"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/><path d="M12 15v6M9 18c-2 2-4 2-5 1"/>',
    arma: '<path d="M0 0L4.5 10 0 14-4.5 10z" fill="M"/><rect x="-1.6" y="13" width="3.2" height="20" fill="#c9a04a"/><path d="M-1.6 17h3.2M-1.6 21h3.2M-1.6 25h3.2M-1.6 29h3.2" stroke="G" stroke-width="1.6"/>',
  },
  roma: {
    tinta: '#e8d9b0', metal: '#d9dde2', mango: '#c8362e',
    guarda: '<path d="M0 10h6V3h10v5h-5V6M20 10h6V3h10v5h-5V6M16 10h4M36 10h4"/>',
    emblema: '<path d="M12 21C5 19 3 12 5 4M12 21c7-2 9-9 7-17"/><path d="M5 8l3 1M4.5 12l3.4 0M6 16l3-1.4M19 8l-3 1M19.5 12l-3.4 0M18 16l-3-1.4"/>',
    arma: '<path d="M0 0L3.6 6 3 20H-3L-3.6 6z" fill="M"/><path d="M0 2v17" stroke="#9aa3ad" stroke-width="0.8"/><rect x="-7" y="20" width="14" height="3" rx="1" fill="#e0b040"/><rect x="-2" y="23" width="4" height="7" fill="G"/><circle cx="0" cy="31.5" r="2.6" fill="#e0b040"/>',
  },
  china: {
    tinta: '#f0c060', metal: '#cfe8dc', mango: '#c23a2a',
    guarda: '<path d="M0 10h4V3h8v7h-4V6M14 10h4V3h8v7h-4V6M28 10h4V3h8v7h-4V6"/>',
    emblema: '<circle cx="12" cy="12" r="9"/><rect x="8.5" y="8.5" width="7" height="7"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21"/>',
    arma: '<path d="M0 0L2.4 7 2 22H-2L-2.4 7z" fill="M"/><ellipse cx="0" cy="22.5" rx="5" ry="1.8" fill="#e0b040"/><rect x="-1.6" y="24" width="3.2" height="7" fill="G"/><path d="M0 31c3 2 1 5 4 6" stroke="G" stroke-width="1.6" fill="none"/>',
  },
  maya: {
    tinta: '#58c9b0', metal: '#2a2f36', mango: '#2f9a8a',
    guarda: '<path d="M0 10h4V7h4V4h4v3h4v3h4V7h4V4h4v3h4v3h4"/><path d="M10 10v0M30 10v0" stroke-width="2.4"/>',
    emblema: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
    arma: '<rect x="-3" y="1" width="6" height="21" rx="2" fill="#8a6a3a"/><path d="M-3 4l-3.4 2 3.4 2M-3 10l-3.4 2 3.4 2M-3 16l-3.4 2 3.4 2M3 4l3.4 2-3.4 2M3 10l3.4 2-3.4 2M3 16l3.4 2-3.4 2" fill="M"/><rect x="-2" y="22" width="4" height="9" fill="G"/>',
  },
  india: {
    tinta: '#f3b0d8', metal: '#e6e9ee', mango: '#b0409a',
    guarda: '<path d="M0 10c0-9 10-9 10 0c0-9 10-9 10 0c0-9 10-9 10 0c0-9 10-9 10 0"/><path d="M5 7v0M15 7v0M25 7v0M35 7v0" stroke-width="2.2"/>',
    emblema: '<path d="M12 21c-5-3-5-10 0-17 5 7 5 14 0 17z"/><path d="M12 21c-7 0-10-5-9-11 4 1 7 5 9 11zM12 21c7 0 10-5 9-11-4 1-7 5-9 11z"/>',
    arma: '<path d="M0 0L6 15H-6z" fill="M"/><path d="M0 3v11" stroke="#9aa3ad" stroke-width="0.8"/><path d="M-6 15v14M6 15v14" stroke="#e0b040" stroke-width="2.2" fill="none"/><path d="M-6 20h12M-6 25h12" stroke="G" stroke-width="2.4"/>',
  },
  orcos: {
    tinta: '#f09a4a', metal: '#6f757c', mango: '#8a4a22',
    guarda: '<path d="M0 10l4-8 4 8 3-5 3 5 4-8 4 8 3-5 3 5 4-8 4 8 4 0"/>',
    emblema: '<path d="M6 10a6 6 0 0 1 12 0c0 3-1 4-2 5v3H8v-3c-1-1-2-2-2-5z"/><path d="M9.5 11v0M14.5 11v0" stroke-width="2.6"/><path d="M5 17c-2-3-3-7-2-11M19 17c2-3 3-7 2-11"/>',
    arma: '<path d="M0 0L5.5 5 3.2 8 6.5 12 3.5 16 4 21H-3L-4 6z" fill="M"/><rect x="-5" y="21" width="10" height="2.6" fill="#3a2c22"/><rect x="-2" y="23.6" width="4" height="8" fill="G"/><path d="M-2 26l4 1.500M-2 28.500l4 1.5" stroke="#2a1a10" stroke-width="0.9"/>',
  },
  muertos: {
    tinta: '#8df0b4', metal: '#e6dfc8', mango: '#39c98a',
    guarda: '<path d="M0 8h7M13 8h14M33 8h7"/><circle cx="10" cy="8" r="3"/><circle cx="30" cy="8" r="3"/><path d="M20 4v8M17 5v6M23 5v6"/>',
    emblema: '<path d="M5 11a7 7 0 0 1 14 0c0 3-1.5 4.5-3 5.500V20H8v-3.500C6.5 15.5 5 14 5 11z"/><circle cx="9.5" cy="11" r="1.9" fill="currentColor"/><circle cx="14.5" cy="11" r="1.9" fill="currentColor"/><path d="M12 13.500v2M10.5 20v-2M13.5 20v-2"/>',
    arma: '<path d="M0 0L3 8 2 22H-2L-3 8z" fill="M"/><circle cx="-2.4" cy="23.5" r="2.6" fill="M"/><circle cx="2.4" cy="23.5" r="2.6" fill="M"/><rect x="-1.7" y="24" width="3.4" height="7" fill="M"/><circle cx="-2.2" cy="31.5" r="2.4" fill="M"/><circle cx="2.2" cy="31.5" r="2.4" fill="M"/><path d="M0 3v15" stroke="G" stroke-width="1.1"/>',
  },
  elfos: {
    tinta: '#9fe8c8', metal: '#dff3ea', mango: '#3f9a6a',
    guarda: '<path d="M0 8c7-7 13 7 20 0s13 7 20 0"/><path d="M8 5.500c2-4 5-3 5-3-1 3-3 4-5 3zM28 10.500c2 4 5 3 5 3-1-3-3-4-5-3z" fill="currentColor"/>',
    emblema: '<path d="M12 3c7 5 7 12 0 18C5 15 5 8 12 3z"/><path d="M12 3v18M12 9l3.5-2.500M12 13l4-2.500M12 9L8.5 6.500M12 13l-4-2.5"/>',
    arma: '<path d="M0 0Q7.5 11 0 23Q-7.5 11 0 0z" fill="M"/><path d="M0 2v20" stroke="#7fbf9f" stroke-width="0.9"/><path d="M0 23c2.5 3-2.5 5 0 9" stroke="G" stroke-width="2.6" fill="none"/><path d="M1.2 26c2-1 3 0 3 0-1 1.5-2 1.5-3 0z" fill="G"/>',
  },
};

// Cursor: el arma apunta arriba a la izquierda, con la punta en la esquina. "mano" lo enciende para lo que se puede tocar.
function cursor(t, mano) {
  const arma = t.arma.replaceAll('"M"', `"${t.metal}"`).replaceAll('"G"', `"${t.mango}"`);
  const halo = mano ? '<g transform="translate(3 3) rotate(-45)" stroke="#ffe08a" stroke-width="4.5" stroke-linejoin="round" opacity="0.95">' + arma + '</g>' : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${halo}<g transform="translate(3 3) rotate(-45)" stroke="#1c160e" stroke-width="1" stroke-linejoin="round">${arma}</g></svg>`;
  return `${url(svg)} 3 3`;
}
const trazo = (cuerpo, w, h, tinta) => url(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="${tinta}" color="${tinta}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${cuerpo}</svg>`);

let puesto = null;
// Aplica el tema de un imperio a toda la página. Sin imperio, vuelve a lo de siempre.
export function aplicarTema(civ) {
  if (civ === puesto) return;
  puesto = civ;
  const raiz = document.documentElement, t = TEMAS[civ];
  if (!t) {
    delete raiz.dataset.tema;
    for (const v of ['--cursor', '--cursor-mano', '--guarda', '--emblema', '--tinta']) raiz.style.removeProperty(v);
    return;
  }
  raiz.dataset.tema = civ;
  raiz.style.setProperty('--cursor', cursor(t, false));
  raiz.style.setProperty('--cursor-mano', cursor(t, true));
  raiz.style.setProperty('--guarda', trazo(t.guarda, 40, 12, t.tinta));
  raiz.style.setProperty('--emblema', trazo(t.emblema, 24, 24, t.tinta));
  raiz.style.setProperty('--tinta', t.tinta);
}
