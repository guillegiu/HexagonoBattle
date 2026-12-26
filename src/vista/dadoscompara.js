// Assets, Animaciones, Dados: cada legendario de ahora y su propuesta nueva, lado a lado y con el mismo recorrido.
import * as THREE from 'three';
import { Dados } from './dados3d.js';
import { TEMAS_DADO } from './dadostema.js';
import { notaNoble } from './dadosnobles.js';

const ESPECIALES = TEMAS_DADO.filter(t => t.fx);
let r = null, lados = null, cual = 'muertos', uno = false, pide = 0, antes = 0, falta = 0, ronda = 0;

// sonido: { dados(), dadoUno(id) }.
export function montarComparacion(el, sonido, clic) {
  if (!r) {
    r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.setScissorTest(true);
    lados = [false, true].map(noble => { const D = new Dados(); D.escena.background = new THREE.Color(0x4f7a46); D.cam = new THREE.PerspectiveCamera(25, 1, 0.1, 60); D.cam.position.set(0, 13, 9.5); D.cam.lookAt(0, 0, 0.2); return { D, noble }; });
  }
  const tirar = () => {
    const mia = ++ronda, vals = [uno ? 1 : 2 + Math.floor(Math.random() * 5), 2 + Math.floor(Math.random() * 5)]; falta = 0;
    let quedan = 2, tiros = null;
    for (const { D, noble } of lados) { D.alDespertar = noble ? null : id => sonido.dadoUno(id); D.lanzar(vals, cual, { tiros, noble }).then(() => { if (mia === ronda && !--quedan) falta = 0.8; }); tiros = tiros || D.tiros; }
  };
  const cuadro = ahora => {
    pide = 0; const marco = r.domElement.parentNode; if (!marco || !marco.isConnected) { ronda++; return; }
    const dt = Math.min(0.05, (ahora - antes) / 1000), w = marco.clientWidth, h = marco.clientHeight; antes = ahora;
    if (w && h) {
      const alto = h > w, W = alto ? w : w / 2, H = alto ? h / 2 : h; r.setSize(w, h, false);
      lados.forEach(({ D }, i) => {
        D.cuadro(dt); D.cam.aspect = W / H; D.cam.fov = W / H < 1.1 ? 24 : 16; D.cam.updateProjectionMatrix();
        const x = alto ? 0 : i * W, y = alto ? (1 - i) * H : 0; r.setViewport(x, y, W, H); r.setScissor(x, y, W, H); r.render(D.escena, D.cam);
      });
    }
    if (falta > 0 && (falta -= dt) <= 0) tirar();
    pide = requestAnimationFrame(cuadro);
  };
  const pintar = () => {
    const t = ESPECIALES.find(x => x.id === cual);
    el.innerHTML = `<div class="achips">${ESPECIALES.map(x => `<button class="${x.id === cual ? 'on' : ''}" aria-pressed="${x.id === cual}" data-ver="${x.id}">${x.nombre}</button>`).join('')}</div>
      <div class="escenario"><b>Actual</b><b>Nuevo</b></div>
      <div class="achips"><button data-tirar>Tirar otra vez</button><button class="${uno ? 'on' : ''}" aria-pressed="${uno}" data-uno="si">Que salga un 1</button><button class="${uno ? '' : 'on'}" aria-pressed="${!uno}" data-uno="no">Otro número</button></div>
      <p><b>${t.nombre}.</b> ${notaNoble(cual)} Al caer se encienden de a uno los puntos que salieron. En el 1, el emblema se levanta como una lámina de luz.</p><p class="anota">En las partidas siguen los actuales. El nuevo dura 3,3 segundos en vez de 3,8 y no oscurece el mapa.</p>`;
    el.querySelector('.escenario').prepend(r.domElement);
    if (!pide) { antes = performance.now(); pide = requestAnimationFrame(cuadro); }
  };
  el.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return; ev.stopPropagation(); clic();
    if (b.dataset.ver) cual = b.dataset.ver; else if (b.dataset.uno) uno = b.dataset.uno === 'si';
    pintar(); sonido.dados(); tirar();
  };
  pintar(); tirar();
}
