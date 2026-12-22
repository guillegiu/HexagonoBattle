// Escena de presentación de Egipto. Sigue la ilustración /facciones/egipto.jpeg.
import * as THREE from 'three';
import { cargarModelo } from './horneado.js';
import { mundo, figura, capa, bandera, palo, curva, distancia, suave, bulto, malla, grupo, pano } from './motor3d.js';
import { H, CAB, DOS, metal, tela, piedra, pelo, cuero, cabeza, filo, madera, terraza, pendon, guardias, lanza } from './kit3d.js';

const cetro = (x, W, L) => { x.strokeStyle = x.fillStyle = '#f0c050'; x.lineWidth = 16; x.strokeRect(12, 12, W - 24, L - 24); x.beginPath(); x.ellipse(W / 2, L * 0.36, 70, 60, 0, 0, 7); x.fill(); x.fillRect(W / 2 - 34, L * 0.36, 68, 150); x.beginPath(); x.moveTo(W / 2 - 120, L * 0.52); x.lineTo(W / 2 - 60, L * 0.28); x.lineTo(W / 2 + 60, L * 0.28); x.lineTo(W / 2 + 120, L * 0.52); x.fill(); };
const ribete = (x, W, L) => { x.strokeStyle = '#e9b84a'; x.lineWidth = 30; x.strokeRect(0, -40, W, L + 34); x.lineWidth = 7; x.strokeRect(36, -40, W - 72, L - 6); };
export async function crear(r) {
  const G = await cargarModelo('/modelos/egipto.bin'), rio = curva([[-14, -36], [-2, -34], [6, -30.6], [12, -26.5], [19, -22.4], [30, -18], [46, -17]]), dR = distancia(rio, 90), ruta = curva([[2.6, -24.5], [4.6, -22], [7, -19], [9.6, -16.6], [12.6, -13]]), dRuta = distancia(ruta);
  const W = mundo(r, {
    cielo: { bajo: 0xffeec4, alto: 0x5aa7d8, brillo: 0xffd98a, foco: 7, fuerza: 0.75, cant: 0.5, sol: [0.75, 0.2, -1] }, niebla: [0xf0d9a4, 0.008], env: { tierra: 0xb08a50 }, sol: { f: 4.4, pos: [18, 26, -10], color: 0xffdca4 },
    suelo: [0xd9ac62, 0xe6c07c, 0xcf9f58, 0, 0.8], montes: [[-125, 12, 0xd9b478, 1.3], [-160, 20, 0xe4c794, 3.1]],
    altura: (x, z) => { const du = Math.sin(x * 0.22 + z * 0.1) * 0.25 + Math.sin(x * 0.09 - z * 0.16 + 1) * 0.5 + bulto(x, z, 24, -50, 20, 1.6) + bulto(x, z, -12, -56, 14, 3) + bulto(x, z, 18.5, -11.6, 3.4, 2.2), c = 1 - suave(2.6, 5, dR(x, z)), pl = 1 - suave(7, 12, Math.hypot(x - 5, z + 42)); return -5 + Math.max(du, -0.06) * (1 - Math.max(c, pl)) - c * 0.75; },
    camino: (x, z) => 0.8 * (1 - suave(0.8, 2.4, dRuta(x, z))), semilla: 12,
  });
  const { k, lejos, cerca, pon, inst, en, aqui } = W, oro = metal(0xe5a53a, DOS), piel = H('piel', { tinte: 0xb87850 }), azul = 0x138a92, blanco = 0xf0e6d2, rayas = H('rayado', { tinte: 0xeab044, tinte2: 0x0f6f80, escala: CAB, aj: [38, 0, 0, 0] });
  const m = {
    cara: cabeza(0xb87850, [0.7, 1, 0]), cejas: pelo(0x120c0a), nemes: rayas, vincha: metal(0xe5a53a, { escala: CAB }), corona: H('cuero', { color: 0x30b8c4 }), coronaOro: metal(0xe8aa40, { escala: CAB }), barba: H('rayado', { tinte: 0x15131a, tinte2: 0x4a3a28, escala: CAB, aj: [42, 0, 0, 0] }),
    coraza: oro, corazaBorde: oro, cuerpo: piel, collar: oro, collarAzul: tela(azul), collarRojo: tela(0xb2402c), escarabajo: metal(0xf4bc50), hombrera: oro, cinturon: metal(0xe5a53a), falda: tela(blanco), panel: tela(azul), panelOro: oro, tiras: metal(0xd99a34, DOS), grebas: oro, piernas: piel, botas: cuero(0x9a6a48), piel, brazal: oro, brazalAzul: tela(azul), brazalete: oro, hoja: filo(0xe8b858), mango: cuero(0x80604c), baculo: metal(0xe5a53a), baculoAzul: tela(0x0f6f80), casco: metal(0xb9c2c8, { escala: CAB, ...DOS }), peto: cuero(0xa9785a),
  };
  m.corona = tela(0x158c96, { escala: CAB });
  const asta = madera(), punta = H('metal', { sinDatos: true, tinte: 0xe5a53a });
  const h = figura(k, G, m, cerca, { iris: '#2e1c10', giro: 0.16, mira: 0.3, omite: ['cuerpo'] }); malla(h.T, G.t_cuerpo, piel); capa(k, h.h, { color: 0x0d4a5c, viento: 0.75, dibujo: ribete });
  const mg = { ...m, collar: tela(0x3f7f96), peto: cuero(0xb98a64), falda: tela(blanco) }, arma = (q, i) => { if (i) return lanza(q, asta, metal(0xc2c9d0, { sinDatos: true })); pendon(k, q, { asta, punta, alto: 2.62, w: 0.25, l: 0.92, color: 0x1a9296, dibujo: cetro, semilla: 21 }); };
  guardias(k, G, mg, cerca, [[-1.05, -0.32, -2.2, 0.42], [-1.75, -0.2, -2.6, 0.4], [-2.4, -0.2, -3.9, 0.4], [-1.35, -0.2, -4.4, 0.4]], arma);
  terraza(cerca, G, 0xd6b88a);
  const cal = piedra(0xe2c79a, { grano: 1.6, ladrillo: 0.25 }), arena = piedra(0xdcb272, { grano: 1.2, ladrillo: 0.6 }), pint = H('rayado', { tinte: 0xd9b27a, tinte2: 0x1a8f96, aj: [1.1, 0.72, 0, 0] });
  for (const [x, z] of [[-3.7, -7.2], [-4.9, -8.6], [-6.1, -10]]) { const c = malla(cerca, G.columnaG, pint); c.position.set(x, -0.4, z); c.scale.setScalar(0.72); } const vi = malla(cerca, new THREE.BoxGeometry(5.6, 0.7, 1.4), piedra(0xf6dcae, { sinDatos: true, grano: 2 })); vi.position.set(-4.95, 2.85, -8.6); vi.rotation.y = -0.86; for (const [y, h, p, c] of [[0.42, 0.16, 1.62, 0xd99a34], [0.0, 0.26, 1.43, 0x14808c], [-0.3, 0.08, 1.46, 0xd99a34]]) { const f = malla(vi, new THREE.BoxGeometry(5.62 + (p - 1.4), h, p), piedra(c, { sinDatos: true, grano: 2 })); f.position.y = y; }
  const hoja = H('hojas', { tinte: 0x2c6420, tinte2: 0x7fae3a, aj: [1, 0, 0, 0], ...DOS }), tr = H('corteza', { color: 0xffd8b0 }); const pc = grupo(cerca, -3.5, -0.6, -4.6); pc.scale.setScalar(0.95); malla(pc, G.palmaT, tr); malla(pc, G.palmaH, hoja);

  pon(G.piramide, arena, 26, -72, 0.42, 4.1); pon(G.piramide, arena, 12.5, -88, 0.42, 3.0); pon(G.piramide, arena, 45, -92, 0.3, 3.4); pon(G.esfinge, piedra(0xdba864, { grano: 1 }), 16.2, -39, -0.5, 1.75, 0.2);
  pon(G.pilono, cal, 4.6, -40, 0.12, 1.55); pon(G.sala, cal, 4.2, -47, 0.12, 1.5); pon(G.obelisco, arena, 1.0, -36.2, 0.1, 1.2); pon(G.obelisco, arena, 9.2, -37.6, 0.1, 1.2); pon(G.estatua, arena, 2.7, -36.9, 0.12, 1); pon(G.estatua, arena, 6.9, -37.4, 0.12, 1);
  for (const x of [1.0, 8.4]) { const q = grupo(lejos, x, W.altura(x, -39), -39 + (x > 4 ? -0.5 : 0.4)); palo(q, asta, 7.4, 0.05); bandera(k, q, { l: 1.7, h: 0.75, alto: 7.3, color: 0x1a9296, semilla: x, dibujo: ribete }); }
  for (const [n, x, z, a, s] of [['casa0', 13.4, -36, 0.2, 1], ['casa1', 11.6, -40, -0.1, 1.1], ['casa0', 20.4, -31, -0.3, 1.2], ['casa1', 22.6, -32, -0.2, 1.1], ['casa0', 24.8, -31, -0.5, 1.2], ['casa1', 19.4, -34.6, 0.3, 1], ['casa0', -4.6, -44, 0.4, 1.2], ['casa1', -7.4, -46, 0.2, 1.2], ['casa0', 28, -34, -0.4, 1.3]]) pon(G[n], cal, x, z, a, s);
  const orilla = (x, z) => dR(x, z) > 3.5 && dR(x, z) < 6 && dRuta(x, z) > 2, lejosR = (x, z) => dR(x, z) > 4 && dRuta(x, z) > 2.5;
  const pal = [...aqui([4.6, -24.4, 0.5, 0.85], [6.0, -23.4, 2, 0.72], [16.2, -14.2, 3, 1.15], [18.4, -28, 1, 0.9], [21.6, -26.6, 4, 1], [15.4, -32, 2, 0.8], [11, -34.4, 1, 0.9], [-1.6, -40, 2, 1.1], [1.2, -27.6, 4, 0.8]), ...en(26, -16, 40, -48, -14, orilla, 0.6, 1)]; inst([[G.palmaT, tr], [G.palmaH, hoja]], pal);
  inst([G.junco, H('hojas', { tinte: 0x44702a, tinte2: 0x9ab04c, aj: [1, 0, 0, 0] })], en(170, -14, 34, -42, -14, (x, z) => dR(x, z) > 2.9 && dR(x, z) < 4.0, 0.7, 1.5)); inst([G.arbusto, H('hojas', { tinte: 0x4a6a2a, tinte2: 0x93a04a, aj: [1, 0, 0, 0] })], en(26, -12, 32, -46, -14, orilla, 0.6, 1.1)); inst([G.roca, piedra(0xb98a56, { grano: 2 })], [...aqui([15.6, -12.4, 0.5, 2.6], [17.6, -13.2, 2, 3], [14.4, -13.6, 1, 1.2]), ...en(40, -16, 40, -60, -12, lejosR, 0.3, 1.1)]);
  W.agua(new THREE.PlaneGeometry(90, 40).rotateX(-Math.PI / 2).translate(12, 0, -28), -5.32, { color: 0x2f8fae });
  // Barcas de vela
  [[0.36, 0.0042, 0], [0.56, 0.0042, 1], [0.13, 0.0042, 2]].forEach(([u0, v, i]) => { const b = grupo(lejos), a = grupo(b); malla(a, G.casco, H('corteza', { color: 0xffbf8a })); palo(a, asta, 2.6, 0.035); const ve = malla(a, new THREE.CylinderGeometry(0.02, 0.02, 1.9, 6), asta); ve.rotation.set(0.45, 0, 0); ve.rotation.x = Math.PI / 2 - 0.35; ve.position.set(0, 2.45, 0.1);
    pano(k, a, { nx: 14, ny: 12, color: 0xf6ead0, roto: 0, agujeros: 0, limpia: true, semilla: i, tex: [4, 4], forma: (uu, vv, t) => [0.05 + 0.34 * Math.cos(uu * 1.4) * Math.sin(vv * 2.8 + 0.2) * (1 + 0.1 * Math.sin(t * 1.3 + i)), 2.4 - vv * 1.75 + uu * 0.32 * (1 - vv), uu * (0.9 - vv * 0.18), 0.9] });
    b.scale.setScalar(1.15); const q = new THREE.Vector3(), d = new THREE.Vector3(); k.vivos.push(t => { const u = (u0 + t * v) % 1; rio.getPointAt(u, q); rio.getTangentAt(u, d); b.position.set(q.x, -5.28 + Math.sin(t * 1.1 + i) * 0.04, q.z); b.rotation.set(0, Math.atan2(d.x, d.z), Math.sin(t * 0.9 + i) * 0.03); }); });
  const mini = H('mini', { tinte: 0x3f7f96, tinte2: 0xe9dcc4, tinte3: 0xb9c2c8, aj: [0, 1.05, 0, 0] }), esc = H('cuero', { color: 0xd8a070 }), cuerpo = [[G.mini, mini], [G.miniEscudo, esc]], pierna = [G.miniPierna, H('mini', { aj: [0, 0, 0, 1], tinte2: 0x9a6440 })];
  W.marcha(ruta, cuerpo, pierna, { filas: 9, col: 4, sep: 0.5, desde: 0.05, vel: 0.016 }); W.formacion(cuerpo, pierna, [...W.bloque(19.4, -27.2, 6, 3, -0.4, 0.62, 0.55, 0.6), ...W.bloque(6.6, -35.2, 7, 2, 0.1, 0.6, 0.6, 0.7), ...W.bloque(13.6, -30.4, 5, 2, 0.5, 0.62, 0.6, 0.7)]);
  const cab = H('cuero', { color: 0xb87850 }); for (const [x, z, a] of [[5.6, -17.6, 1.3], [13.0, -33.6, -1.4], [8.6, -20.4, 1.15]]) pon(G.carro, cab, x, z, a, 0.68);
  W.bruma(20, -2.5, -70, 46, 0xffe9bc, 0.4); W.bruma(-6, -2, -66, 36, 0xffe9bc, 0.35, -0.4);
  return W;
}
