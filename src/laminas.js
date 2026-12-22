// Láminas provisorias de los imperios de fantasía, dibujadas por código (SVG).
// Se usan solo mientras falte la ilustración en public/ (por ejemplo public/cartas/caballero-orcos.jpeg):
// en cuanto el archivo existe, el juego muestra el archivo.

const PALETA = {
  orcos: { cielo: ['#2b0f14', '#8f2f18', '#f2953a'], astro: '#ffd27a', lejos: '#5a2318', medio: '#3d1a14', suelo: '#2c1912', claro: '#7a4a2a', luz: '#ff8a2a', agua: ['#6b2c1c', '#2a1214'], tela: '#c2451e' },
  muertos: { cielo: ['#0b0d1c', '#252c4a', '#587f7a'], astro: '#e9f3df', lejos: '#2a3150', medio: '#1b2038', suelo: '#12131f', claro: '#54546a', luz: '#6dffa8', agua: ['#2c4a52', '#0d1424'], tela: '#4d3a6e' },
  elfos: { cielo: ['#12475a', '#5cb3a4', '#f7efc4'], astro: '#fffbe0', lejos: '#4f9c8c', medio: '#2f7560', suelo: '#1f4d38', claro: '#d9dfc4', luz: '#ffe9a0', agua: ['#6cc5bd', '#1d5a66'], tela: '#2f8fa8' },
};

// Azar fijo: la misma lámina sale siempre igual.
function azar(semilla) {
  let s = semilla;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
const n = v => Math.round(v * 10) / 10;

function fondo(civ, w, h, rnd) {
  const p = PALETA[civ], piso = h * 0.72;
  let o = `<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.cielo[0]}"/><stop offset=".55" stop-color="${p.cielo[1]}"/><stop offset="1" stop-color="${p.cielo[2]}"/></linearGradient>
    <radialGradient id="h"><stop offset="0" stop-color="${p.astro}" stop-opacity=".75"/><stop offset="1" stop-color="${p.astro}" stop-opacity="0"/></radialGradient>
    <radialGradient id="v" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
    <linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.agua[0]}"/><stop offset="1" stop-color="${p.agua[1]}"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#c)"/>`;
  const ax = w * 0.7, ay = h * 0.26, r = Math.min(w, h) * 0.09;
  o += `<circle cx="${ax}" cy="${ay}" r="${r * 4}" fill="url(#h)"/><circle cx="${ax}" cy="${ay}" r="${r}" fill="${p.astro}"/>`;
  if (civ === 'elfos') {
    // Bosque de troncos gigantes, con copas arriba.
    for (const [color, cant, grosor] of [[p.lejos, 9, 0.028], [p.medio, 6, 0.05]]) {
      for (let i = 0; i < cant; i++) {
        const x = ((i + rnd() * 0.8) / cant) * w, g = grosor * w * (0.7 + rnd() * 0.6);
        o += `<path d="M${n(x - g)} ${piso + h * 0.06}Q${n(x - g * 0.4)} ${n(h * 0.4)} ${n(x - g * 0.5)} 0H${n(x + g * 0.5)}Q${n(x + g * 0.4)} ${n(h * 0.4)} ${n(x + g)} ${piso + h * 0.06}z" fill="${color}"/>`;
      }
      for (let i = 0; i < cant * 2; i++) o += `<ellipse cx="${n(rnd() * w)}" cy="${n(rnd() * h * 0.07)}" rx="${n(w * (0.08 + rnd() * 0.07))}" ry="${n(h * (0.05 + rnd() * 0.05))}" fill="${color}"/>`;
    }
  } else {
    for (const [color, base, alto, pasos] of [[p.lejos, 0.66, 0.28, 9], [p.medio, 0.71, 0.17, 13]]) {
      let d = `M0 ${h}V${n(h * base)}`;
      for (let i = 0; i <= pasos; i++) d += `L${n(((i + 0.5) / pasos) * w)} ${n(h * (base - alto * (i % 2 ? 0.15 + rnd() * 0.2 : 0.45 + rnd() * 0.55)))}`;
      o += `<path d="${d}L${w} ${h}z" fill="${color}"/>`;
    }
  }
  o += `<path d="M0 ${n(piso)}Q${w * 0.3} ${n(piso - h * 0.035)} ${w * 0.55} ${n(piso)}T${w} ${n(piso - h * 0.02)}V${h}H0z" fill="${p.suelo}"/>`;
  if (civ === 'orcos') {
    for (let i = 0; i < 16; i++) { const x = (i / 15) * w, a = h * (0.09 + rnd() * 0.04), g = w * 0.018; o += `<path d="M${n(x - g)} ${n(piso + 8)}V${n(piso - a)}l${n(g)} ${n(-g * 2)}l${n(g)} ${n(g * 2)}V${n(piso + 8)}z" fill="#1d0f0c"/>`; }
  } else if (civ === 'muertos') {
    for (let i = 0; i < 8; i++) { const x = rnd() * w, y = piso + rnd() * h * 0.08, t = h * 0.035; o += `<path d="M${n(x - t * 0.6)} ${n(y)}v${n(-t)}a${n(t * 0.6)} ${n(t * 0.6)} 0 0 1 ${n(t * 1.2)} 0v${n(t)}z" fill="#34374d" transform="rotate(${n(rnd() * 16 - 8)} ${n(x)} ${n(y)})"/>`; }
    for (let i = 0; i < 4; i++) o += `<ellipse cx="${n(rnd() * w)}" cy="${n(piso + rnd() * h * 0.06)}" rx="${n(w * 0.35)}" ry="${n(h * 0.022)}" fill="#a9d6c4" opacity=".13"/>`;
  }
  return o;
}
// Chispas, ánimas o luciérnagas por delante, y sombra en los bordes.
function frente(civ, w, h, rnd) {
  let o = '';
  for (let i = 0; i < 26; i++) o += `<circle cx="${n(rnd() * w)}" cy="${n(h * 0.2 + rnd() * h * 0.75)}" r="${n(Math.min(w, h) * (0.002 + rnd() * 0.005))}" fill="${PALETA[civ].luz}" opacity="${n(0.3 + rnd() * 0.7)}"/>`;
  return o + `<rect width="${w}" height="${h}" fill="url(#v)"/>`;
}

// Los motivos se dibujan en un cuadro de 400 x 400, apoyados en y = 400.
const EMBLEMA = {
  orcos: c => `<g fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"><path d="M-24 30L22 -26M24 30L-22 -26"/></g><path d="M8 -34q26-4 30 20q-16-2-22 4zM-8 -34q-26-4-30 20q16-2 22 4z" fill="${c}"/>`,
  muertos: c => `<path d="M0 -34c-22 0-32 15-32 32 0 12 6 18 12 22v12h40v-12c6-4 12-10 12-22 0-17-10-32-32-32z" fill="${c}"/><g fill="#15161f"><circle cx="-12" cy="-2" r="8"/><circle cx="12" cy="-2" r="8"/><path d="M0 8l-5 10h10zM-8 24h3v8h-3zM5 24h3v8h-3z"/></g>`,
  elfos: c => `<path d="M0 -38C26 -18 26 16 0 38C-26 16 -26 -18 0 -38z" fill="${c}"/><path d="M0 -28V36M0 -8l12-10M0 -8l-12-10M0 10l14-12M0 10l-14-12" stroke="#1f4d38" stroke-width="3.5" fill="none"/>`,
};
const emblema = (civ, x, y, s, c = '#f6d98a') => `<g transform="translate(${x} ${y}) scale(${s})">${EMBLEMA[civ](c)}</g>`;

const BUSTO = {
  orcos: `<path d="M40 400C44 300 100 262 200 262S356 300 360 400z" fill="#4a3020"/><path d="M28 400C22 316 70 268 122 284L150 400z" fill="#6a6660"/><path d="M372 400C378 316 330 268 278 284L250 400z" fill="#6a6660"/>
    <g fill="#e6dcc0"><path d="M50 310L14 236L84 284zM96 284L82 212L134 280zM350 310L386 236L316 284zM304 284L318 212L266 280z"/></g>
    <path d="M150 250h100v44q-50 34-100 0z" fill="#567a36"/><path d="M104 168L52 138L112 206zM296 168L348 138L288 206z" fill="#6f9a45"/>
    <path d="M116 130C118 74 156 56 200 56S282 74 284 130C290 210 262 280 200 284C138 280 110 210 116 130z" fill="#6f9a45"/><path d="M134 222C150 268 170 280 200 284S250 268 266 222C240 238 160 238 134 222z" fill="#5d853a"/>
    <path d="M134 138L188 158L134 164zM266 138L212 158L266 164z" fill="#2f4a1c"/><path d="M146 152l30 9-28 7zM254 152l-30 9 28 7z" fill="#ffd04a"/><path d="M184 176q16 22 32 0l6 20q-22 14-44 0z" fill="#577d35"/>
    <path d="M152 232q48 18 96 0" stroke="#2c3f1a" stroke-width="6" fill="none"/><path d="M156 238l-4-46 24 44zM244 238l4-46-24 44z" fill="#f3ead2"/>
    <path d="M176 62Q170 8 200 0Q230 8 224 62z" fill="#1d1410"/><path d="M180 44h40v10h-40z" fill="#c2451e"/><path d="M132 96l26 60M144 92l20 44" stroke="#b5311a" stroke-width="7" opacity=".8"/>`,
  muertos: `<path d="M30 400C40 290 110 262 200 262S360 290 370 400z" fill="#241f38"/><path d="M200 262C90 262 84 110 124 62C152 28 248 28 276 62C316 110 310 262 200 262z" fill="#33294f"/><path d="M200 276C122 270 116 130 146 94C166 72 234 72 254 94C284 130 278 270 200 276z" fill="#0c0b14"/>
    <path d="M200 92C158 92 142 122 142 156C142 182 152 196 166 206L170 240H230L234 206C248 196 258 182 258 156C258 122 242 92 200 92z" fill="#e2dcc8"/><g fill="#14121c"><ellipse cx="175" cy="160" rx="18" ry="20"/><ellipse cx="225" cy="160" rx="18" ry="20"/><path d="M200 178l-10 22h20zM176 216h4v24h-4zM188 216h4v24h-4zM208 216h4v24h-4zM220 216h4v24h-4z"/></g>
    <g fill="#6dffa8"><circle cx="175" cy="162" r="7"/><circle cx="225" cy="162" r="7"/><circle cx="175" cy="162" r="15" opacity=".3"/><circle cx="225" cy="162" r="15" opacity=".3"/></g>
    <path d="M166 100L178 50L188 88L200 38L212 88L222 50L234 100z" fill="#8f8a66"/><path d="M164 98h72v12h-72z" fill="#b5ad7c"/><path d="M60 400L108 300L200 330L292 300L340 400" fill="none" stroke="#8f8a66" stroke-width="10"/><circle cx="200" cy="334" r="15" fill="#6dffa8"/>`,
  elfos: `<path d="M62 400C70 306 124 280 200 280S330 306 338 400z" fill="#2c6a4a"/><path d="M62 400C64 310 110 280 150 282L178 400zM338 400C336 310 290 280 250 282L222 400z" fill="#2f8fa8"/>
    <path d="M126 150C112 250 108 310 134 356L168 300V150zM274 150C288 250 292 310 266 356L232 300V150z" fill="#e9d58a"/><path d="M172 236h56v50q-28 26-56 0z" fill="#dcb892"/>
    <path d="M140 160L84 106L136 206zM260 160L316 106L264 206z" fill="#f0d3b4"/><path d="M138 130C140 84 166 66 200 66S260 84 262 130C264 198 240 256 200 264C160 256 136 198 138 130z" fill="#f0d3b4"/>
    <path d="M134 156C124 80 160 46 200 46S276 80 266 156C256 112 234 96 200 92C166 96 144 112 134 156z" fill="#f0dd96"/>
    <path d="M152 148q16-10 34 0M214 148q18-10 34 0" stroke="#a88544" stroke-width="5" fill="none"/><g fill="#fff"><path d="M154 164q16-14 32 0q-16 10-32 0zM214 164q16-14 32 0q-16 10-32 0z"/></g><g fill="#1f8a7a"><circle cx="170" cy="163" r="6.5"/><circle cx="230" cy="163" r="6.5"/></g>
    <path d="M200 170l-7 32h12" stroke="#c99f78" stroke-width="4" fill="none"/><path d="M180 226q20 12 40 0" stroke="#b0604e" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M138 118Q200 84 262 118" stroke="#f6d98a" stroke-width="6" fill="none"/><path d="M200 78l12 20-12 20-12-20z" fill="#7fe8ff"/><path d="M200 300l20 24-20 30-20-30z" fill="#f6d98a"/>`,
};

const OBRA = {
  orcos: `<path d="M60 400L84 250H316L340 400z" fill="#4a3a30"/><path d="M128 260L150 90H250L272 260z" fill="#66564a"/><path d="M126 96L140 62H260L274 96z" fill="#3d3029"/><g fill="#e6dcc0"><path d="M136 70L104 8L160 62zM264 70L296 8L240 62zM172 62L166 22L190 62zM228 62L234 22L210 62z"/></g>
    <path d="M184 62Q176 30 200 4Q224 30 216 62z" fill="#ff8a2a"/><path d="M192 62Q188 42 200 26Q212 42 208 62z" fill="#ffe08a"/><path d="M168 400V320Q200 280 232 320V400z" fill="#160c09"/><path d="M176 130h48v96l-24-18-24 18z" fill="#c2451e"/>
    ${[30, 62, 94, 284, 316, 348].map(x => `<path d="M${x} 400V318l11-28 11 28V400z" fill="#2b1a12"/>`).join('')}`,
  muertos: `<path d="M70 400V236H330V400z" fill="#3c3d55"/><path d="M148 250V120H252V250z" fill="#484a66"/><path d="M140 124L200 -20L260 124z" fill="#1c1d2e"/><g fill="#33344b"><path d="M58 400V190H98V400zM302 400V190H342V400z"/></g><path d="M50 194L78 96L106 194zM294 194L322 96L350 194z" fill="#1c1d2e"/>
    <g fill="#6dffa8"><path d="M186 230V170Q200 146 214 170V230zM122 330V286Q134 266 146 286V330zM254 330V286Q266 266 278 286V330zM72 250v-24q6-10 12 0v24zM316 250v-24q6-10 12 0v24z"/></g><path d="M168 400V322Q200 270 232 322V400z" fill="#0d0e18"/>`,
  elfos: `<path d="M150 400Q182 300 168 190H232Q218 300 250 400z" fill="#b7a98f"/><path d="M168 220Q120 200 96 150M232 220Q280 200 304 150" stroke="#b7a98f" stroke-width="18" fill="none"/><g fill="#3f8f55"><circle cx="200" cy="80" r="84"/><circle cx="104" cy="128" r="62"/><circle cx="296" cy="128" r="62"/></g><g fill="#63b36f"><circle cx="180" cy="56" r="52"/><circle cx="92" cy="112" r="36"/><circle cx="284" cy="108" r="38"/></g>
    <g fill="#f4f2e8"><path d="M40 400V250H82V400zM318 400V230H360V400zM156 270h88v16h-88z"/></g><path d="M32 254L61 160L90 254zM310 234L339 130L368 234z" fill="#57b8a6"/><g fill="#ffe9a0"><path d="M54 300v-18q7-12 14 0v18zM332 286v-18q7-12 14 0v18z"/><circle cx="150" cy="120" r="7"/><circle cx="246" cy="90" r="7"/><circle cx="212" cy="140" r="6"/></g><path d="M184 400V346Q200 322 216 346V400z" fill="#5a4a38"/>`,
};

const INVENTO = {
  orcos: `<g transform="translate(200 210)">${Array.from({ length: 8 }, (_, i) => `<rect x="-22" y="-142" width="44" height="50" fill="#8b8f96" transform="rotate(${i * 45})"/>`).join('')}<circle r="110" fill="#8b8f96"/><circle r="84" fill="#6a6e76"/><circle r="34" fill="#2c1912"/></g>
    <g transform="rotate(38 200 220)"><rect x="188" y="90" width="24" height="290" rx="8" fill="#6e4524"/><path d="M130 50h140v76H130z" fill="#4c4f57"/><path d="M130 50h140v18H130z" fill="#a9adb6"/></g>`,
  muertos: `<path d="M168 60H232V150L316 318Q334 378 270 384H130Q66 378 84 318L168 150z" fill="#bfe8dc" opacity=".35"/><path d="M122 250H278L314 320Q330 374 270 380H130Q70 374 86 320z" fill="#39d98a"/><ellipse cx="200" cy="250" rx="78" ry="13" fill="#a6ffcf"/><path d="M158 44H242V70H158z" fill="#7a5a3a"/>
    <g fill="#c9ffe2"><circle cx="160" cy="300" r="13"/><circle cx="236" cy="322" r="18"/><circle cx="196" cy="276" r="8"/><circle cx="206" cy="200" r="10" opacity=".7"/><circle cx="190" cy="150" r="7" opacity=".6"/></g>${'<path d="M168 60V150L84 318" stroke="#e8fff6" stroke-width="6" fill="none" opacity=".7"/>'}`,
  elfos: `<g transform="translate(200 200)" fill="none" stroke="#f6d98a" stroke-width="11"><circle r="150"/><ellipse rx="150" ry="52" transform="rotate(30)"/><ellipse rx="150" ry="52" transform="rotate(-30)"/><ellipse rx="52" ry="150"/></g><path d="M200 108L244 200L200 292L156 200z" fill="#7fe8ff"/><path d="M200 108L244 200H200z" fill="#d2f8ff"/><path d="M182 350h36l22 50h-80z" fill="#d9b25a"/>`,
};

const barco = civ => {
  const p = PALETA[civ];
  const casco = { orcos: '#4a2c1a', muertos: '#23243a', elfos: '#f1ecdc' }[civ];
  const borde = { orcos: '#e6dcc0', muertos: '#6dffa8', elfos: '#f6d98a' }[civ];
  return `<rect x="194" y="30" width="12" height="270" fill="#3b2818"/><path d="M204 44Q330 130 316 262H204z" fill="${p.tela}"/><path d="M196 70Q104 150 100 262H196z" fill="${p.tela}" opacity=".85"/>${emblema(civ, 250, 186, 1.05)}
    <path d="M36 268Q60 300 70 300H330Q352 290 372 240Q376 340 300 372H110Q50 350 36 268z" fill="${casco}"/><path d="M60 306H344" stroke="${borde}" stroke-width="8"/>
    ${[110, 160, 210, 260, 306].map(x => `<circle cx="${x}" cy="334" r="9" fill="${borde}"/>`).join('')}`;
};
const cofre = civ => {
  const p = PALETA[civ];
  let monedas = '';
  const r = azar(77);
  for (let i = 0; i < 26; i++) monedas += `<ellipse cx="${n(92 + r() * 216)}" cy="${n(196 + r() * 34)}" rx="19" ry="12" fill="${i % 3 ? '#f2c84b' : '#ffe394'}" stroke="#a87c1c" stroke-width="3"/>`;
  return `<path d="M60 190Q60 70 200 70T340 190z" fill="${p.claro}"/><path d="M78 190Q80 92 200 92T322 190z" fill="#150f0c"/>${monedas}<path d="M50 222H350V390H50z" fill="${p.claro}"/><g fill="#c9a040"><path d="M50 222H350V240H50zM50 372H350V390H50zM84 222h22v168H84zM294 222h22v168h-22z"/></g><circle cx="200" cy="304" r="50" fill="#2a1d12"/>${emblema(civ, 200, 304, 0.85)}`;
};
const estandarte = (civ, x, alto, s) => `<g transform="translate(${x} 0)"><rect x="-5" y="${400 - alto}" width="10" height="${alto}" fill="#3b2818"/><path d="M-${s} ${410 - alto}H${s}V${410 - alto + s * 3}L0 ${410 - alto + s * 2.4}L-${s} ${410 - alto + s * 3}z" fill="${PALETA[civ].tela}"/>${emblema(civ, 0, 410 - alto + s * 1.2, s / 52)}</g>`;

const usar = (cuerpo, x, y, s) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s * 100) / 100})">${cuerpo}</g>`;

// Camino que se aleja serpenteando hacia el horizonte.
function camino(civ, w, h) {
  const c = { orcos: '#8a6238', muertos: '#75727f', elfos: '#eef0e2' }[civ], y = h * 0.71;
  let o = `<path d="M${w * 0.12} ${h}C${w * 0.3} ${h * 0.86} ${w * 0.75} ${h * 0.85} ${w * 0.49} ${y}H${w * 0.52}C${w * 0.98} ${h * 0.85} ${w * 0.72} ${h * 0.9} ${w * 0.78} ${h}z" fill="${c}"/>`;
  for (const [x, yy, r] of [[0.42, 0.965, 0.05], [0.58, 0.93, 0.04], [0.5, 0.9, 0.03], [0.65, 0.87, 0.025], [0.6, 0.83, 0.016]]) o += `<ellipse cx="${w * x}" cy="${h * yy}" rx="${w * r}" ry="${h * r * 0.28}" fill="#000" opacity=".16"/>`;
  return o;
}

function dibujar(civ, tipo) {
  const [w, h] = tipo === 'faccion' ? [1600, 900] : ['ruta', 'ejercito', 'puerto'].includes(tipo) ? [1280, 930] : [900, 1240];
  const rnd = azar(civ.length * 97 + tipo.length * 31 + 7);
  const piso = h * 0.72;
  let m = '';
  const centrado = (cuerpo, ancho, base) => usar(cuerpo, (w - ancho) / 2, base - ancho, ancho / 400);
  if (tipo === 'faccion') m = usar(OBRA[civ], w * 0.5, piso - 640 * 0.86, 1.6) + usar(BUSTO[civ], w * 0.06, h - 700, 1.75);
  else if (tipo === 'caballero') m = usar(estandarte(civ, 200, 400, 60), w * 0.5 + 40, h - 980, 1.9) + centrado(BUSTO[civ], 880, h);
  else if (tipo === 'monumento') m = centrado(OBRA[civ], 760, h * 0.88);
  else if (tipo === 'carreteras') m = camino(civ, w, h) + usar(OBRA[civ], w * 0.36, piso - 225, 0.58) + usar(estandarte(civ, 200, 300, 44), w * 0.02, h * 0.9 - 400, 1);
  else if (tipo === 'ruta') m = camino(civ, w, h) + usar(OBRA[civ], w * 0.4, piso - 275, 0.7) + usar(estandarte(civ, 200, 340, 50), -20, h * 0.95 - 400, 1) + usar(estandarte(civ, 200, 260, 38), w * 0.7, h * 0.86 - 400, 1);
  else if (tipo === 'ejercito') {
    m = [0.08, 0.36, 0.64, 0.92].map(x => usar(estandarte(civ, 200, 400, 46), w * x - 260, h - 830, 1.3)).join('')
      + [0.2, 0.5, 0.8].map(x => usar(BUSTO[civ], w * x - 170, h - 520, 0.85)).join('')
      + [0.03, 0.35, 0.65, 0.97].map(x => usar(BUSTO[civ], w * x - 220, h - 400, 1.1)).join('');
  } else if (tipo === 'puerto') {
    let olas = `<rect y="${h * 0.68}" width="${w}" height="${h * 0.32}" fill="url(#a)"/>`;
    for (let i = 0; i < 22; i++) olas += `<path d="M${n(rnd() * w)} ${n(h * (0.71 + rnd() * 0.28))}q28-11 56 0t56 0" stroke="#fff" stroke-width="4" fill="none" opacity=".28"/>`;
    m = usar(OBRA[civ], w * 0.62, h * 0.7 - 400 * 0.95, 0.95) + olas + usar(barco(civ), w * 0.1, h * 0.92 - 640, 1.65);
  } else if (tipo === 'invento') m = `<circle cx="${w / 2}" cy="${h * 0.52}" r="${w * 0.55}" fill="url(#h)" opacity=".6"/>` + centrado(INVENTO[civ], 680, h * 0.8);
  else m = centrado(cofre(civ), 760, h * 0.86);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${fondo(civ, w, h, rnd)}${m}${frente(civ, w, h, rnd)}</svg>`;
}

// faltan: dirección -> cuándo se vio que el archivo no estaba. Se vuelve a probar pasado un rato,
// para que una página que quedó abierta tome el archivo real cuando aparece, sin recargar.
const hechas = new Map(), faltan = new Map();
const REINTENTO = 30000;
const sigueFaltando = src => faltan.has(src) && Date.now() - faltan.get(src) < REINTENTO;
// Qué lámina es una dirección de public/: { civ, tipo }, o null si no es de un imperio de fantasía.
function cual(src) {
  const a = /^\/(?:bonos|cartas)\/([a-z]+)-([a-z]+)\.jpeg$/.exec(src), b = /^\/facciones\/([a-z]+)\.jpeg$/.exec(src);
  const [tipo, civ] = a ? [a[1], a[2]] : b ? ['faccion', b[1]] : [];
  return PALETA[civ] ? { civ, tipo } : null;
}
function provisoria(src) {
  const q = cual(src);
  if (!q) return null;
  if (!hechas.has(src)) hechas.set(src, URL.createObjectURL(new Blob([dibujar(q.civ, q.tipo)], { type: 'image/svg+xml' })));
  return hechas.get(src);
}
// Dirección a usar para una ilustración: el archivo, o su lámina provisoria si ya se supo que falta.
export const fuente = src => (sigueFaltando(src) ? provisoria(src) : src);
// Una imagen que no cargó: se pasa a la provisoria; si no hay, se quita y queda el dibujo de siempre.
export function sinImagen(img) {
  const src = img.getAttribute('src');
  const otra = provisoria(src);
  if (!otra) { img.remove(); return; }
  faltan.set(src, Date.now());
  img.src = otra;
}
