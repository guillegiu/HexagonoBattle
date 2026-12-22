// Escena de presentación de los elfos. Sigue la ilustración /facciones/elfos.jpeg.
import * as THREE from 'three';
import { cargarModelo } from './horneado.js';
import { mundo, figura, capa, curva, distancia, suave, bulto, malla, grupo, follaje, azar } from './motor3d.js';
import { H, CAB, DOS, metal, filo, tela, piedra, pelo, cuero, cabeza, madera, terraza, pendon, guardias, lanza, pendones } from './kit3d.js';

const rama = (x, W, L) => { x.fillStyle = x.strokeStyle = '#e8eef4'; x.lineWidth = 7; x.strokeRect(20, 20, W - 40, L - 40); const cx = W / 2, by = L * 0.74; x.lineWidth = 9; x.lineCap = 'round';
  x.beginPath(); x.moveTo(cx, by); x.lineTo(cx, L * 0.38); x.stroke(); for (const d of [-1, 1]) for (const [y, a, l, w] of [[0.7, 0.95, 120, 24], [0.6, 0.75, 118, 24], [0.5, 0.5, 96, 20]]) { x.save(); x.translate(cx, L * y); x.rotate(d * a); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-w * 1.4, -l * 0.55, 0, -l); x.quadraticCurveTo(w * 1.4, -l * 0.55, 0, 0); x.fill(); x.restore(); }
  x.save(); x.translate(cx, L * 0.25); x.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 14 : i % 4 ? 34 : 60; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } x.fill(); x.restore(); };
const orla = (x, W, L) => { x.strokeStyle = '#d3b05e'; x.lineWidth = 14; x.strokeRect(0, -40, W, L + 34); };
export async function crear(r) {
  const G = await cargarModelo('/modelos/elfos.bin'), T = [8.6, -47], via = curva([[7.6, -36], [8.6, -30], [9.2, -25], [10.4, -20], [12.6, -15.4], [16, -10]]), dV = distancia(via), pla = (x, z) => Math.hypot((x - 8) / 1.45, z + 31), dT = (x, z) => Math.hypot(x - T[0], z - T[1]);
  const W = mundo(r, {
    cielo: { bajo: 0xd2ecf6, alto: 0x55a0dc, cant: 0.4, fuerza: 0.35, brillo: 0xfff6e0, sol: [0.8, 0.4, -1] }, niebla: [0xc6dfe8, 0.0072], env: { tierra: 0x7a8a5a, contra: 0xffe6c0 },
    suelo: [0x5f8f30, 0x8fae48, 0xd2c8ae, 1, 0.5], montes: [[-140, 15, 0x86b07c, 1.3], [-175, 24, 0x98bcb0, 2.9], [-205, 34, 0xaccbd8, 0.6]],
    altura: (x, z) => { const q = Math.max(1 - suave(1.8, 3.6, dV(x, z)), 1 - suave(7, 11, pla(x, z)), 1 - suave(7, 11, dT(x, z))), d = Math.sin(x * 0.28 + z * 0.16) * 0.2 + Math.sin(x * 0.13 - z * 0.21) * 0.28 + bulto(x, z, -14, -58, 14, 5) + bulto(x, z, 36, -62, 17, 7) + bulto(x, z, 8, -92, 34, 4); return -5 + d * (1 - q); },
    camino: (x, z) => Math.max(1 - suave(1.7, 2.3, dV(x, z)), 1 - suave(5.6, 6.8, pla(x, z))), semilla: 41,
  });
  const { k, lejos, cerca, pon, inst, en, aqui } = W, oro = metal(0xd9ab52, DOS), plata = metal(0xb9c4cf, DOS), cota = H('mallas', { tinte: 0xaeb6bd, ...DOS }), azul = tela(0x1f6fa8), rubio = pelo(0xc9a262), piel = H('piel', { tinte: 0xe0b08c }), joya = (o) => H('metal', { tinte: 0x3f9fd8, aj: [0, 1, 0, 0], ...o });
  const m = {
    cara: cabeza(0xe0b08c, [0.4, 0, 0]), cejas: pelo(0x8a6a3c), pelo: rubio, corona: metal(0xe0b55c, { escala: CAB, relieve: 0.3, ...DOS }), coronaOro: metal(0xf0c668, { escala: CAB, relieve: 0.3 }), gema: joya({ escala: CAB }), yelmo: metal(0xb9c4cf, { escala: CAB, ...DOS }),
    malla: cota, peto: plata, petoOro: oro, hombrera: plata, hombreraOro: oro, panuelo: azul, broche: oro, cinturon: cuero(0x8a5e42), hebilla: oro, joya: joya(), faldares: plata, faldaresOro: oro, faldaM: cota, faldaOro: oro, panel: azul, panelOro: oro, piernas: cuero(0x6a4c3a), botas: metal(0xaab4be, DOS), grebas: plata, rodillera: plata,
    piel, mangaM: cota, brazal: plata, brazalOro: oro, correa: cuero(0x8a5e42), hoja: filo(0xd4dee6), guarda: oro, mango: cuero(0x6a4030), escudo: metal(0xb4c0cc, DOS), escudoOro: oro, escudoG: joya(),
  };
  const asta = madera(), punta = metal(0xc6ced6, { sinDatos: true }), h = figura(k, G, m, cerca, { iris: '#3f7a9a', giro: 0.14, mira: 0.34 }); capa(k, h.h, { color: 0x1c6aa4, dibujo: orla });
  const arma = (q, i) => { if (i === 0) pendon(k, q, { asta, punta, alto: 2.72, w: 0.36, l: 1.0, color: 0x2277b2, dibujo: rama, remate: [G.aguila, metal(0xdfe6ec)], sr: 1.15, semilla: 6 }); else lanza(q, asta, punta, 2.35); }, gs = guardias(k, G, m, cerca, [[-1.05, -0.38, -2.1, 0.42], [-2.1, -0.2, -3.0, 0.42], [-2.5, -0.2, -4.6, 0.42], [1.02, -0.6, -2.5, 0.2]], arma, { iris: '#3f6a8a' }); capa(k, gs[0].h, { color: 0x1a5f94, viento: 0.45, semilla: 8 });
  terraza(cerca, G, 0xc6bda8, 0xc2b699);
  const marmol = piedra(0xe4dfd2, { grano: 1.4, ladrillo: 0.25 }), cen = grupo(cerca, -5.3, -0.5, -9.4); cen.scale.setScalar(1.05); malla(cen, G.cenador, piedra(0xe2ddd0, { grano: 2.4 })); const vi = malla(cen, G.vidrio, new THREE.MeshPhysicalMaterial({ color: 0x9fd4ec, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false })); vi.castShadow = false;
  const hiedra = H('hojas', { tinte: 0x3a7424, tinte2: 0x8fba46, aj: [1, 0, 0, 0], ...DOS }); follaje(cen, [[1.2, 2.7, 1.2, 0.3], [0, 2.75, 1.7, 0.28], [1.7, 2.6, 0, 0.3], [1.25, 1.9, 1.25, 0.2], [0.05, 1.8, 1.75, 0.18], [-1.2, 2.75, 1.2, 0.3], [1.3, 1.2, 1.2, 0.17]], 420, 0.13, hiedra, 7);

  // El árbol gigante, con casas en las ramas
  const S = 1.5, ay = W.altura(...T), azulT = H('teja', { tinte: 0x3a7fa8, tinte2: 0xe6e2d8, aj: [6, 0, 1, 0.3] }); pon(G.arbol, H('corteza', { color: 0xffffff }), ...T, 0.1, S); pon(G.arbolCasas, azulT, ...T, 0.1, S, 0.1);
  const a = azar(14), bol = []; for (let i = 0; i < 34; i++) { const g = i * 2.4, q = Math.sqrt((i + 0.5) / 34) * 9.6; bol.push([T[0] + Math.cos(g) * q, ay + 14.6 - q * q * 0.045 + (a() - 0.4) * 2.4, T[1] + Math.sin(g) * q * 0.85, 1.9 + a() * 0.9]); }
  const blancas = H('hojas', { tinte: 0x7fa3d0, tinte2: 0xe2ecf8, aj: [1, 0, 0, 0], ...DOS }), copaM = H('hojas', { tinte: 0x5c82b6, tinte2: 0xa6c2e2, aj: [1, 0, 0, 0] }); follaje(lejos, bol, 15000, 0.7, blancas, 3); inst([G.copa, copaM], bol.map(([x, y, z, R], i) => [x, y - 2.0 * R * 0.62, z, i, R * 0.72]));

  const casas = [['casa2', 1.4, -24.6, 1.2, 1.2], ['casa0', 0.0, -30, 1.3, 1.1], ['casa1', -1.8, -27.6, 0.4, 1], ['casa0', -3.6, -34, 0.9, 1.1], ['casa1', -1.4, -37.5, 0.3, 1.1], ['casa0', -7, -41, 0.6, 1], ['casa1', -9.5, -46, 1, 1], ['casa0', -13, -52, 0.5, 1.1], ['casa1', -15.5, -54, 1.2, 1], ['casa0', 15.8, -21.4, -0.4, 1.15], ['casa2', 19.6, -23.4, -0.7, 1.3], ['casa0', 22, -28.6, 0.4, 1.2], ['casa1', 20, -37.4, -0.5, 1.1], ['casa0', 24, -41, 0.6, 1.1], ['casa0', 31, -58, 0.4, 1.3], ['casa1', 34, -59.5, -0.4, 1.3], ['casa0', 37, -60, 1, 1.3], ['casa1', 40, -61, 0.2, 1.3]]; for (const [n, x, z, g, s] of casas) pon(G[n], azulT, x, z, g, s, 0.1);
  pon(G.arco, marmol, 9.0, -26.6, -0.1, 0.92, 0.1); pon(G.templo, H('teja', { tinte: 0x9ab4c2, tinte2: 0xe6e2d8, aj: [5, 1, 1, 0.2] }), 17.6, -32.4, -0.75, 1.3, 0.5); pon(G.templo, H('teja', { tinte: 0x5f93b4, tinte2: 0xe6e2d8, aj: [5, 1, 1, 0.2] }), 0.0, -42.6, 0.5, 0.85, 0.3);
  for (const [x, z, s] of [[3.0, -39, 1.3], [15.2, -41, 1.45], [-4.8, -52, 1.6], [28, -62, 1.8], [19.6, -47, 1.2], [-12, -60, 1.6]]) pon(G.torreE, azulT, x, z, 0, s); pon(G.kiosco, azulT, 13.0, -36.8, 0, 1.5, 0.2); pon(G.kiosco, azulT, 4.2, -34.8, 0, 1.3, 0.2);
  const ac = []; for (let x = -22; x < 52; x += 1.65) ac.push([x, -4.9, -60 - Math.sin((x - 8) * 0.06) * 4, 0, 1.1]); inst([G.acueducto, marmol], ac);
  const libre = (x, z) => dV(x, z) > 2.6 && pla(x, z) > 7 && dT(x, z) > 6.5 && casas.every(c => Math.hypot(x - c[1], z - c[2]) > 2.5) && Math.hypot(x - 17.6, z + 32.4) > 4.6, cerro = (x, z) => libre(x, z) && z < -38, verde = H('hojas', { tinte: 0x2f5e1e, tinte2: 0x7eab3c, aj: [1, 0, 0, 0] });
  inst([G.cipres, H('hojas', { tinte: 0x1c4420, tinte2: 0x4f8034, aj: [1.4, 0, 0, 0] })], [...aqui([4.0, -21.8, 0, 0.95], [5.2, -21.0, 0, 0.8], [13.4, -28.6, 0, 0.9], [14.4, -29.2, 0, 0.8], [17.6, -17.6, 0, 1.3], [13.8, -23.6, 0, 0.75], [-0.6, -34.6, 0, 1], [22.4, -34, 0, 1]), ...en(34, -26, 46, -76, -38, cerro, 0.7, 1.3)]);
  inst([[G.copa, verde], [G.tronco, H('corteza')]], [...aqui([-1.0, -24.0, 0, 0.9], [2.4, -28.0, 1, 0.8], [18.4, -27, 2, 0.8]), ...en(80, -30, 52, -86, -40, cerro, 0.7, 1.3)]); inst([G.arbusto, verde], [...aqui([2.8, -20.8, 0, 1.8], [2.4, -22.6, 1, 1.4], [6.6, -18.0, 0, 1.3], [14.6, -17.4, 2, 1.2], [0.4, -22.4, 1, 1.7]), ...en(110, -18, 34, -58, -13, libre, 0.7, 1.6)]);
  const cu = [[G.mini, H('mini', { tinte: 0xb4bec8, tinte2: 0x2673ac, tinte3: 0xb9c4cf, aj: [0, 1.0, 0, 0] })], [G.miniCapa, H('mini', { tinte: 0x2673ac, tinte2: 0x2673ac, tinte3: 0x2673ac, aj: [0, 0, 0, 1] })]], pi = [G.miniPierna, H('mini', { aj: [0, 0, 0, 1], tinte2: 0x4a4e58 })];
  W.marcha(via, cu, pi, { filas: 18, col: 5, sep: 0.48, desde: 0.34 }); W.formacion(cu, pi, W.bloque(4.4, -30.4, 10, 6, 0.15, 0.62, 0.48, 0.58));
  pendones(k, W, [[9.0, -20.4, 2.8], [12.4, -17.4, 2.8], [2.8, -29.6, 2.7], [5.8, -29.4, 2.7]], asta, { color: 0x2277b2, dibujo: rama }); W.bruma(-8, -1.5, -66, 34, 0xf0f7fa, 0.35); W.bruma(28, -1, -72, 38, 0xf0f7fa, 0.35, -0.3);
  return W;
}
