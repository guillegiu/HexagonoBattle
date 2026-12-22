// Escena de presentación de Roma. Sigue la ilustración /facciones/roma.jpeg.
import * as THREE from 'three';
import { cargarModelo, matHorneado as H } from './horneado.js';
import { mundo, figura, capa, estandarte, bandera, palo, travesano, curva, distancia, suave, bulto, malla, grupo, piso, borde } from './motor3d.js';

const corona = (x, W, L) => {
  x.strokeStyle = x.fillStyle = '#ffd76a'; x.lineWidth = 9; x.strokeRect(26, 22, W - 52, L - 90); x.lineWidth = 3; x.strokeRect(40, 36, W - 80, L - 118);
  const cx = W / 2, cy = L * 0.42; x.beginPath(); x.arc(cx, cy, 48, 0, 7); x.fill();
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 1.25 - i * 0.29, px = cx + s * Math.cos(a) * 118, py = cy + Math.sin(a) * 128; for (const d of [-0.6, 0.6]) { const dir = Math.atan2(-Math.cos(a) * 128, -s * -Math.sin(a) * 118) + d; x.save(); x.translate(px, py); x.rotate(dir); x.beginPath(); x.ellipse(20, 0, 22, 8, 0, 0, 7); x.fill(); x.restore(); } }
  x.fillStyle = '#e8b84a'; for (let i = 0; i < W; i += 14) x.fillRect(i, L - 58, 10, 58);
};
export async function crear(r) {
  const G = await cargarModelo('/modelos/roma.bin'), via = curva([[5.5, -34], [6.2, -28], [7.0, -22], [8.6, -18], [11, -14.3], [14.5, -10]]), dVia = distancia(via), plaza = (x, z) => Math.hypot((x - 6.6) / 1.5, z + 31);
  const W = mundo(r, {
    cielo: { bajo: 0xb9def2, alto: 0x3a86d0, nube: 0xffffff, cant: 0.35, fuerza: 0.35 }, niebla: [0xbfd6df, 0.0075], env: { tierra: 0x8a7a58, contra: 0xffd9a0 },
    suelo: [0x64822c, 0x8d9440, 0xc9b892, 1, 0.5], montes: [[-120, 13, 0x7fa06a, 1], [-150, 22, 0x8fb09a, 2.4], [-190, 34, 0xa3c2cc, 0.4]],
    altura: (x, z) => { const l = bulto(x, z, -14, -54, 13, 6) + bulto(x, z, 33, -60, 14, 8) + bulto(x, z, -30, -40, 14, 6) + bulto(x, z, 46, -42, 13, 6) + bulto(x, z, 8, -86, 30, 4), on = Math.sin(x * 0.31 + z * 0.17) * 0.18 + Math.sin(x * 0.13 - z * 0.23 + 2) * 0.25, q = Math.max(1 - suave(1.6, 4, dVia(x, z)), 1 - suave(8, 13, plaza(x, z)), 1 - suave(8, 11, Math.hypot(x - 5.2, z + 42))); return -5 + (l + on) * (1 - q * 0.95); },
    camino: (x, z) => Math.max(1 - suave(1.7, 2.3, dVia(x, z)), 1 - suave(6.0, 7.2, plaza(x, z)), 1 - suave(6.6, 7.4, Math.hypot(x - 5.2, z + 42))),
  });
  const { k, lejos, cerca, pon, inst, en, aqui } = W, tela = (c, o) => H('pano', { tinte: c, ...o }), metal = (c, o) => H('metal', { tinte: c, ...o }), P = (t, o) => H('piedra', { tinte: t, ...o }), cab = 0.235;
  const oro = metal(0xe0a040), acero = metal(0xaab2bc), rojo = tela(0xb3161a), cuero = H('cuero', { color: 0xb08a72 }), piel = H('piel', { tinte: 0xd09a72 });
  const m = {
    cara: H('piel', { tinte: 0xd09a72, escala: cab, aj: [0.8, 0, 0.55, 1] }), cejas: H('pelo', { tinte: 0x24160d, escala: cab }), casco: metal(0x9aa3ad, { escala: cab, side: THREE.DoubleSide }), cascoOro: metal(0xe0a040, { escala: cab }), portaOro: metal(0xd09438, { escala: cab }), acero2: metal(0xc2c9d0, { escala: cab }), cresta: H('pelo', { tinte: 0xb81418, escala: cab, aj: [1, 0, 0, 0] }),
    coraza: metal(0xe0a040, { side: THREE.DoubleSide }), corazaBorde: oro, medalla: oro, hombrera: metal(0xb9c1ca, { side: THREE.DoubleSide }), hombreraOro: oro, bandolera: cuero, panuelo: rojo, cuerpo: rojo, cinturon: cuero, hebilla: oro, tiras: H('cuero', { color: 0xa8826a, side: THREE.DoubleSide }), tachas: oro, falda: tela(0xb3161a, { side: THREE.DoubleSide }), piernas: piel, grebas: metal(0xb98238, { side: THREE.DoubleSide }), greba2: metal(0xaab2bc, { side: THREE.DoubleSide }), botas: cuero,
    piel, manga: tela(0xb3161a, { side: THREE.DoubleSide }), brazal: metal(0xc98d3a, { side: THREE.DoubleSide }), cuero, hoja: H('metal', { tinte: 0xb8c2cc, aj: [0, 1, 0, 0] }), madera: H('cuero', { color: 0xd8a070 }), escudo: tela(0xb01519, { relieve: 0.3 }), escudoOro: oro, umbo: acero, segmentata: metal(0xb4bcc6, { side: THREE.DoubleSide }),
  };
  const asta = H('corteza', { sinDatos: true, escala: 2, color: 0xffc890 }), punta = H('metal', { sinDatos: true, tinte: 0xe0a040 });
  const h = figura(k, G, m, cerca, { iris: '#4a2f18', giro: 0.2, mira: 0.3 }); capa(k, h.h, { color: 0xb0141a });
  // Portaestandarte con el águila, y legionarios detrás.
  const g = figura(k, G, m, cerca, { pref: 'g', x: -1.0, y: -0.42, z: -2.3, giro: 0.42, iris: '#4a2f18', fase: 1 }), p = grupo(g.h, -0.2, 0, 0.27); palo(p, asta, 2.72); travesano(p, asta, 2.62, 0.92);
  for (const s of [-1, 1]) { const f = malla(p, new THREE.ConeGeometry(0.034, 0.12, 4), punta); f.rotation.z = -s * Math.PI / 2; f.position.set(s * 0.52, 2.62, 0.02); }
  const ag = malla(p, G.aguila, oro); ag.position.set(0, 2.7, 0.02); ag.scale.setScalar(1.25);
  estandarte(k, p, { alto: 2.61, w: 0.38, l: 0.98, color: 0xbc161b, dibujo: corona }); capa(k, g.h, { color: 0x9c1218, viento: 0.45, semilla: 8 });
  for (const [x, z, a, f] of [[-2.35, -3.3, 0.5, 2], [-2.3, -5.2, 0.45, 3], [-3.2, -4.7, 0.45, 4]]) { const s = figura(k, G, m, cerca, { pref: 'g', x, y: -0.1, z, giro: a, iris: '#3a2414', fase: f }), q = grupo(s.h, -0.2, 0, 0.27); palo(q, asta, 2.25); const c = malla(q, new THREE.ConeGeometry(0.036, 0.3, 4), acero); c.position.y = 2.38; c.scale.z = 0.35; }
  const tem = malla(cerca, G.temploG, P(0xcfc4ae, { grano: 2, ladrillo: 0.15 })); tem.position.set(-6.3, -0.3, -10.2); tem.rotation.y = 0.75;
  const V = [[-3.6, -13], [-1.05, -1.6], [0.56, -0.5], [1.3, 0.62], [2.15, 2.3]], cal = P(0xbcae92, { grano: 6 });
  piso(cerca, G.losas, P(0xb3a588, { grano: 5 }), V); borde(cerca, V, G.murete0, cal, 1.64, G.bloque, cal, 0.24, [0.2, -0.7, -0.95]);

  // La ciudad
  const marmol = P(0xc9bda4, { grano: 1.5, ladrillo: 0.35 }), temploM = H('teja', { tinte: 0xb4552a, tinte2: 0xd6ccb8, aj: [5, 1, 1, 0] }), casaM = H('teja', { tinte: 0xb4552a, tinte2: 0xd9cfb8, aj: [5, 0, 1, 0] });
  pon(G.coliseo, marmol, 5.2, -42, 0.1, 1.12, 0.1); pon(G.arco, P(0xd2c6ae, { grano: 1.6, ladrillo: 0.3 }), 7.4, -25.6, -0.12, 0.92, 0.1); pon(G.templo, temploM, 15.8, -31.5, -0.75, 1.3, 0.5); pon(G.templo, temploM, -2.2, -42, 0.6, 0.9, 0.35); pon(G.templo, temploM, 14.7, -20.8, -0.6, 0.72, 0.35);
  for (const [n, x, z, a, s] of [['casa2', 1.0, -25.4, 1.35, 1.1], ['casa0', 0.4, -31, 1.3, 1.1], ['casa1', -2.3, -28.6, 0.4, 1], ['casa0', -4.4, -33, 0.9, 1], ['casa1', -1.9, -36.5, 0.3, 1], ['casa0', -6.4, -38.5, 0.6, 1], ['casa1', -8.5, -42.5, 1, 1], ['casa0', -11.8, -47, 0.5, 1], ['casa1', -13.6, -48, 1.2, 0.9], ['casa0', 13.2, -24.6, -0.4, 1], ['casa2', 17.6, -24.4, -0.8, 1.2], ['casa0', 19.5, -28, 0.4, 1.1], ['casa1', 14.8, -38.6, -0.5, 1], ['casa0', 19, -40.5, 0.6, 1], ['casa0', 28.5, -56, 0.4, 1], ['casa1', 30.6, -56.5, -0.4, 1.1], ['casa0', 32.8, -57, 1, 1]]) pon(G[n], casaM, x, z, a, s, 0.12);
  const lad = P(0xb98a62, { grano: 1.8, ladrillo: 0.6 }), ac = []; for (let x = -13; x < 46; x += 1.5) ac.push([x, -4.7, -54 - Math.sin((x - 8) * 0.06) * 4, 0, 1.0]); inst([G.acueducto, lad], ac);
  const libre = (x, z) => dVia(x, z) > 2.6 && plaza(x, z) > 7.4 && Math.hypot(x - 5.2, z + 42) > 8 && Math.hypot(x - 15.8, z + 31.5) > 4.5 && Math.hypot(x - 14.7, z + 20.8) > 2.6, cerro = (x, z) => libre(x, z) && z < -36, verde = o => H('hojas', { tinte: 0x24451a, tinte2: 0x5d8a2c, aj: [1, 0, 0, 0], ...o });
  inst([G.cipres, H('hojas', { tinte: 0x16321a, tinte2: 0x3d6428, aj: [1.4, 0, 0, 0] })], [...aqui([1.9, -22.6, 0, 1.15], [4.0, -22.4, 0, 0.8], [5.0, -21.6, 0, 0.72], [10.1, -29, 0, 0.8], [11.0, -29.6, 0, 0.75], [7.6, -16.3, 0, 0.95], [15.6, -17.2, 0, 1.25], [12.6, -22.6, 0, 0.7], [-0.6, -34, 0, 0.9], [20, -35, 0, 1]), ...en(46, -26, 44, -70, -36, cerro, 0.7, 1.2)]);
  inst([[G.copa, verde()], [G.tronco, H('corteza')]], [...aqui([-1.0, -24.4, 0, 0.9], [2.2, -28.2, 1, 0.7], [16.4, -26.8, 2, 0.8]), ...en(70, -28, 46, -74, -40, cerro, 0.6, 1.15)]);
  inst([G.arbusto, verde()], [...aqui([3.0, -21.3, 0, 1.7], [2.6, -23.0, 1, 1.3], [6.2, -18.2, 0, 1.2], [13.2, -17, 2, 1.1], [0.2, -23.2, 1, 1.6]), ...en(170, -20, 34, -62, -13, libre, 0.7, 1.7)]);
  pon(G.busto, marmol, 6.0, -20.6, 0.2, 1, 0.15); pon(G.busto, marmol, 12.3, -28.2, -0.4, 1, 0.15);
  const mini = H('mini', { tinte: 0xa9b2bc, tinte2: 0xa81418, tinte3: 0x9aa3ad, aj: [0, 0.98, 0, 0] }), cuerpo = [[G.mini, mini], [G.miniEscudo, H('mini', { tinte: 0xb01519, tinte2: 0xb01519, tinte3: 0xb01519, aj: [0, 0, 0, 1] })]], pierna = [G.miniPierna, H('mini', { aj: [0, 0, 0, 1], tinte2: 0xa81418 })];
  W.marcha(via, cuerpo, pierna, { filas: 19, col: 5, sep: 0.46, desde: 0.2 }); W.formacion(cuerpo, pierna, W.bloque(3.4, -29.6, 11, 7, 0.15, 0.6, 0.44, 0.55));
  for (const [x, z] of [[9.0, -18.6], [11.4, -15.2], [2.2, -29.4], [4.7, -29.2]]) { const q = grupo(lejos, x, W.altura(x, z), z); palo(q, asta, 2.4, 0.025); travesano(q, asta, 2.3, 0.6); estandarte(k, q, { w: 0.25, l: 0.75, alto: 2.28, color: 0xbc161b, dibujo: corona, semilla: x }); }
  W.bruma(-8, -1.5, -62, 30, 0xeaf3f5, 0.3); W.bruma(24, -1, -66, 34, 0xeaf3f5, 0.3, -0.3);
  return W;
}
