// Desestimado: la primera versión de los dados especiales, demasiado cargada. Solo se mira en Assets.
// No está en el catálogo: nadie la consigue ni la usa. En el juego van los de dadosnobles.js, con el mismo id.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { crearAura } from './dadofiguras.js';
import { Dados } from './dados3d.js';
import { CARAS, PUNTOS, TEMAS_DADO, lienzo } from './dadostema.js';
import { FIGURAS, cuerpoVivo, sueloVivo } from './dadosvivos.js';

const ESPECIALES = TEMAS_DADO.filter(t => t.fx);

// Un dado de lado 1, centrado, con las caras en el mismo orden que el clásico. Se puede tirar o exhibir.
function crearDadoViejo(id) {
  const tema = ESPECIALES.find(t => t.id === id);
  const g = new THREE.Group();
  const vivo = { uT: { value: 0 }, uK: { value: 0 }, uS: { value: 0 } };
  const mats = cuerpoVivo(tema.id, CARAS, PUNTOS, vivo, n => lienzo(tema, n));
  const cubo = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 4, tema.puas ? 0.18 : 0.14), mats);
  cubo.castShadow = true;
  g.add(cubo);
  // Adornos de esquina: quedan dentro del cubo de lado 1, así el dado sigue apoyando bien.
  if (tema.puas || tema.esferas) {
    const mat = tema.puas ? new THREE.MeshStandardMaterial({ color: tema.puas, flatShading: true }) : new THREE.MeshStandardMaterial({ color: tema.esferas, roughness: 0.25 });
    const geo = tema.puas ? new THREE.ConeGeometry(0.085, 0.24, 6) : new THREE.SphereGeometry(0.085, 12, 10);
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
      const m = new THREE.Mesh(geo, mat), d = new THREE.Vector3(x, y, z);
      m.position.copy(d).multiplyScalar(tema.puas ? 0.43 : 0.412);
      if (tema.puas) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      m.castShadow = true;
      g.add(m);
    }
  }
  // vida(t, k, s): mueve figura, brillo y partículas. k va de 0 a 1: cuánto "despertó" la figura del 1. s: segundos desde que despertó.
  const figura = new THREE.Group();
  figura.position.y = 0.49;
  figura.rotation.x = -Math.PI / 2;
  g.add(figura);
  const mover = FIGURAS[tema.id](figura, vivo);
  const aura = crearAura(tema.fx);
  g.add(aura.grupo);
  // El piso solo cambia en una tirada: en las muestras el dado está en el aire.
  const suelo = sueloVivo(tema.id, vivo);
  g.add(suelo.grupo);
  g.userData.vida = (t, k = 0, s = k * 1.6) => {
    vivo.uT.value = t; vivo.uK.value = k; vivo.uS.value = s;
    if (g.userData.rueda) suelo.mover(k, s, g);
    mover(t, k, s);
    // Las partículas no giran con el dado: flotan siempre derechas a su alrededor.
    aura.grupo.quaternion.copy(g.quaternion).invert();
    aura.mover(t, k);
  };
  return g;
}

let r = null, D = null, cual = 'muertos', uno = true, pide = 0, antes = 0, falta = 0, ronda = 0;

// sonido: { dados(), dadoUno(id) }.
export function montarDadosViejos(el, sonido, clic) {
  if (!r) {
    r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping;
    D = new Dados(); D.escena.background = new THREE.Color(0x4f7a46); D.cam = new THREE.PerspectiveCamera(16, 1, 0.1, 60); D.cam.position.set(0, 13, 9.5); D.cam.lookAt(0, 0, 0.2);
  }
  const tirar = suena => {
    const mia = ++ronda; falta = 0; D.alDespertar = suena ? id => sonido.dadoUno(id) : null;
    D.lanzar([uno ? 1 : 2 + Math.floor(Math.random() * 5), 2 + Math.floor(Math.random() * 5)], cual, { viejo: crearDadoViejo }).then(() => { if (mia === ronda) falta = 0.8; });
  };
  const cuadro = ahora => {
    pide = 0; const marco = r.domElement.parentNode; if (!marco || !marco.isConnected) { ronda++; return; }
    const dt = Math.min(0.05, (ahora - antes) / 1000), w = marco.clientWidth, h = marco.clientHeight; antes = ahora;
    if (w && h) { r.setSize(w, h, false); D.cuadro(dt); D.cam.aspect = w / h; D.cam.fov = w / h < 1.1 ? 24 : 16; D.cam.updateProjectionMatrix(); r.render(D.escena, D.cam); }
    if (falta > 0 && (falta -= dt) <= 0) tirar(false);
    pide = requestAnimationFrame(cuadro);
  };
  const pintar = () => {
    const t = ESPECIALES.find(x => x.id === cual);
    el.innerHTML = `<div class="achips">${ESPECIALES.map(x => `<button class="${x.id === cual ? 'on' : ''}" aria-pressed="${x.id === cual}" data-ver="${x.id}">${x.nombre}</button>`).join('')}</div>
      <div class="escenario uno"></div>
      <div class="achips"><button data-tirar>Tirar otra vez</button><button class="${uno ? 'on' : ''}" aria-pressed="${uno}" data-uno="si">Que salga un 1</button><button class="${uno ? '' : 'on'}" aria-pressed="${!uno}" data-uno="no">Otro número</button></div>
      <p><b>${t.nombre}.</b> ${t.antes}</p><p class="anota">Es la versión anterior, solo para mirar. No sale en cofres, no se crea ni se usa en partidas: en su lugar va la nueva, también para quien ya tenía el dado.</p>`;
    el.querySelector('.escenario').prepend(r.domElement);
    if (!pide) { antes = performance.now(); pide = requestAnimationFrame(cuadro); }
  };
  el.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return; ev.stopPropagation(); clic();
    if (b.dataset.ver) cual = b.dataset.ver; else if (b.dataset.uno) uno = b.dataset.uno === 'si';
    pintar(); sonido.dados(); tirar(true);
  };
  pintar(); tirar(false);
}
