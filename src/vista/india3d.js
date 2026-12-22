// Escena de presentación de India. Sigue la ilustración /facciones/india.jpeg.
import * as THREE from 'three';
import { cargarModelo } from './horneado.js';
import { mundo, figura, capa, palo, curva, distancia, suave, bulto, malla, grupo, pano } from './motor3d.js';
import { H, CAB, DOS, metal, filo, tela, piedra, pelo, cuero, cabeza, madera, terraza, pendon, guardias, lanza, pendones } from './kit3d.js';

const loto = (x, W, L) => { x.fillStyle = x.strokeStyle = '#eebc48'; x.lineWidth = 20; x.strokeRect(10, 10, W - 20, L - 20); for (const [cx, cy, s] of [[W / 2, L * 0.55, 1], [W / 2, L * 0.86, 0.35]]) for (const [a, l, w] of [[-1.25, 118, 24], [1.25, 118, 24], [-0.85, 130, 30], [0.85, 130, 30], [-0.42, 145, 34], [0.42, 145, 34], [0, 155, 36]]) { x.save(); x.translate(cx, cy); x.rotate(a); x.scale(s, s); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-w * 1.6, -l * 0.55, 0, -l); x.quadraticCurveTo(w * 1.6, -l * 0.55, 0, 0); x.fill(); x.lineWidth = 6; x.strokeStyle = 'rgba(90,40,20,.75)'; x.stroke(); x.restore(); } };
export async function crear(r) {
  const G = await cargarModelo('/modelos/india.bin'), rio = curva([[-10, -84], [10, -76], [24, -62], [36, -52], [60, -46]]), dR = distancia(rio, 80), plaza = (x, z) => Math.max(Math.abs(x - 9) - 13, Math.abs(z + 24) - 14.5);
  const W = mundo(r, {
    cielo: { bajo: 0xffdcae, alto: 0x7cb0d0, brillo: 0xffd080, foco: 5, fuerza: 0.7, cant: 0.65, nube: 0xfff0d0, sombra: 0xeebc8c, sol: [0.8, 0.14, -1] }, niebla: [0xf5cf98, 0.0095], env: { tierra: 0x9a5a3a, contra: 0xffc070 }, sol: { color: 0xffd09a, f: 4.4, pos: [20, 24, -4] }, clave: { color: 0xffe0bc, f: 3.3 }, contra: { color: 0xffb45e, f: 2.4 },
    suelo: [0x8a9440, 0xb8a452, 0xd9b27e, 1, 0.7], montes: [[-150, 14, 0xd9a684, 2.2], [-190, 22, 0xe8bf98, 0.6]],
    altura: (x, z) => { const c = 1 - suave(5, 9, dR(x, z)), d = Math.max(-0.05, Math.sin(x * 0.2 + z * 0.13) * 0.25 + bulto(x, z, 44, -80, 18, 1.6)); return -5 + d * (1 - Math.max(c, 1 - suave(0, 4, plaza(x, z)))) - c * 0.9; }, camino: (x, z) => 1 - suave(1, 3, plaza(x, z)), semilla: 19,
  });
  const { k, lejos, cerca, pon, inst, en, aqui } = W, oro = metal(0xe3a440, DOS), bro = o => H('brocado', { tinte: 0x86182e, tinte2: 0xdf9f3e, aj: [21, 0, 0, 0], ...DOS, ...o }), azul = 0x1f5672, arena = 0xb3573c, are = o => piedra(arena, { grano: 1.4, ladrillo: 0.45, ...o }), blanco = piedra(0xead9ba, { grano: 1.2 });
  const m = {
    cara: cabeza(0xb77c54, [0.7, 0.25, 0]), cejas: pelo(0x0f0b0a), barba: pelo(0x14100f), bigote: pelo(0x14100f), turbante: tela(0x8c1b30, { escala: 1 }), franja: tela(0xe0a040), joya: metal(0xf0b848, { escala: CAB }), gema: metal(0x0fa060, { escala: CAB, aj: [0, 1, 0, 0] }), perlas: tela(0xf4ecdc, { relieve: 0 }), pluma: tela(0xf6f4ee), almofar: H('mallas', { tinte: 0xb6bec4, ...DOS }),
    malla: H('mallas', { tinte: 0xb6bec4 }), mangaM: H('mallas', { tinte: 0xb6bec4, ...DOS }), chaleco: bro(), chalecoOro: oro, colgante: metal(0xf0b848), bandolera: cuero(0xb08060), cuello: oro, faja: tela(0x187080), fajaCae: tela(0x187080), fajaOro: oro, cinto: cuero(0xa8744c), saco: bro(), sacoOro: oro, enagua: tela(0x8c1b30), pantalon: tela(0x2a2c28), piernas: tela(0x2a2c28), botas: cuero(0x7a5238), vaina: cuero(0x7a2c28), vainaOro: oro, ribete: oro, mangaT: tela(0x7c162a), brazal: metal(0xd99a3a, DOS), piel: H('piel', { tinte: 0xb77c54 }), hoja: filo(0xc8d0d6), guarda: metal(0xe3a440), mango: cuero(0x6a4430),
    casco: metal(0xb4bcc4, { escala: CAB }),
  };
  const asta = madera(), punta = H('metal', { sinDatos: true, tinte: 0xe3a440 }), ac = metal(0xc2c9d0, { sinDatos: true }), h = figura(k, G, m, cerca, { iris: '#3a2212', giro: 0.14, mira: 0.32 });
  const mg = (t2, tur) => ({ ...m, turbante: tela(tur), tunica: tela(t2), peto: metal(0xaab2ba, DOS), mangaT: tela(t2), brazal: cuero(0x9a6a48), faja: tela(0xb03a22), saco: tela(t2), enagua: tela(0xe9dfca), rodela: H('cuero', { color: 0xf0b070, ...DOS }), rodelaOro: oro, joya: metal(0xf0b848, { escala: CAB }) }), M1 = mg(azul, 0xc04a1e), M2 = mg(0x4c5478, 0xb8bcc4);
  const pc = [0x1c5a7c, 0xb02a22], arma = i0 => (q, i) => { if (i0 + i < 2) pendon(k, q, { asta, punta: i0 + i ? punta : punta, alto: 2.72 - i * 0.1, w: 0.28, l: 0.92, color: pc[i0 + i], dibujo: loto, semilla: 12 + i }); else lanza(q, asta, ac, 2.35); };
  guardias(k, G, M1, cerca, [[-1.05, -0.36, -2.0, 0.42], [-2.0, -0.2, -3.6, 0.42]], arma(0)); guardias(k, G, M1, cerca, [[1.0, -0.6, -2.3, 0.2]], arma(5)); guardias(k, G, M2, cerca, [[-2.1, -0.2, -2.7, 0.42], [-2.9, -0.2, -4.4, 0.42], [-1.35, -0.2, -4.6, 0.42]], arma(5), { omite: ['rodela', 'rodelaOro'] });
  terraza(cerca, { ...G, bloque: G.pilar }, 0xb0583e, 0xc07a58);
  const hoja = H('hojas', { tinte: 0x2c6420, tinte2: 0x86ae3a, aj: [1, 0, 0, 0], ...DOS }), tr = H('corteza', { color: 0xffd8b0 }); const pa = grupo(cerca, -4.3, -0.8, -5.6); malla(pa, G.palmaT, tr); malla(pa, G.palmaH, hoja);

  const doble = (a, b, x, z, g, s, dy = 0) => { pon(G[a], are(), x, z, g, s, dy); pon(G[b], blanco, x, z, g, s, dy); };
  doble('mezquita', 'mezquitaD', -7.6, -34, 0.42, 1.62, 0.6); doble('puerta', 'puertaD', 6.4, -36.6, 0.06, 1.42); doble('torre', 'torreD', 13.6, -36.4, 0, 1.42); doble('torre', 'torreD', -0.9, -36.2, 0, 1.42);
  const mu = []; for (const x of [1.0, 2.9]) mu.push([x, -4.9, -36.5, 0, 1.3]); for (const x of [10.2, 12.2]) mu.push([x, -4.9, -36.6, 0, 1.3]); inst([G.muro, are()], mu);
  const ga = []; for (let i = 0; i < 8; i++) ga.push([15.6 + i * 1.44, -4.95, -35.4 + i * 0.86, -0.54, 1.38]); inst([G.galeria, are()], ga); const gb = []; for (let i = 0; i < 9; i++) gb.push([28 + i * 0.6, -4.95, -28 + i * 1.5, -1.19, 1.38]); inst([G.galeria, are()], gb);
  const tem = piedra(0xc98c60, { grano: 1.2, ladrillo: 0.3 }); for (const [x, z, s, a] of [[31, -78, 1.9, -0.4], [36.5, -82, 1.4, -0.4], [25.6, -82, 1.1, -0.2], [2, -96, 1.5, 0]]) pon(G.shikhara, tem, x, z, a, s); pon(G.torre, tem, 42, -74, 0, 1.2); pon(G.torreD, blanco, 42, -74, 0, 1.2);
  const lej = (x, z) => dR(x, z) > 7.5 && plaza(x, z) > 5 && z < -40 && Math.hypot(x + 7.6, z + 34) > 10 && Math.hypot(x - 32, z + 79) > 5; inst([[G.palmaT, tr], [G.palmaH, hoja]], [...aqui([17.4, -39.6, 0, 1.0], [30.4, -41.6, 2, 1.15], [21.4, -40, 1, 0.8], [36, -45, 3, 1.1]), ...en(26, -30, 60, -88, -42, lej, 0.8, 1.2)]);
  inst([[G.copa, H('hojas', { tinte: 0x3a5a20, tinte2: 0x8a9a3c, aj: [1, 0, 0, 0] })], [G.tronco, H('corteza')]], en(110, -40, 64, -96, -42, lej, 0.7, 1.4)); inst([G.arbusto, H('hojas', { tinte: 0x4a6a24, tinte2: 0x98a048, aj: [1, 0, 0, 0] })], en(70, -30, 60, -90, -40, lej, 0.6, 1.4));
  W.agua(new THREE.PlaneGeometry(130, 80).rotateX(-Math.PI / 2).translate(20, 0, -70), -5.34, { color: 0x6f9a9c, claro: 0xffe6b0 });
  [[0.52, 1.5, 0], [0.66, 1.2, 1]].forEach(([u0, s, i]) => { const b = grupo(lejos); malla(b, G.casco, H('corteza', { color: 0xffbf8a })); palo(b, asta, 2.6, 0.035); pano(k, b, { nx: 14, ny: 12, color: 0xf6ead0, roto: 0, agujeros: 0, limpia: true, semilla: i, tex: [4, 4], forma: (u, v, t) => [0.05 + 0.3 * Math.cos(u * 1.4) * Math.sin(v * 2.8 + 0.2), 2.5 - v * 1.8, u * (0.6 + v * 0.35), 0.9] }); b.scale.setScalar(s); const q = new THREE.Vector3(), d = new THREE.Vector3(); k.vivos.push(t => { const u = u0 + Math.sin(t * 0.02 + i) * 0.05; rio.getPointAt(u, q); rio.getTangentAt(u, d); b.position.set(q.x, -5.3 + Math.sin(t + i) * 0.03, q.z); b.rotation.set(0, Math.atan2(d.x, d.z), Math.sin(t * 0.9 + i) * 0.03); }); });

  // Elefantes que se mecen, caballería e infantería
  const eleM = piedra(0x6d6a6c, { grano: 5 }), marf = tela(0xf2e6cc), man = tela(0xa81f24), how = metal(0xe0a43c);
  for (const [x, z, a, s, f] of [[4.6, -28.4, 0.75, 0.86, 0], [8.2, -28.6, 0.75, 0.86, 1.4], [11.8, -29, 0.75, 0.86, 2.9]]) { const e = grupo(lejos, x, -5, z); e.rotation.y = a; e.scale.setScalar(s); malla(e, G.elefante, eleM); malla(e, G.colmillos, marf); malla(e, G.manta, man); malla(e, G.howdah, how); k.vivos.push(t => { e.rotation.z = Math.sin(t * 0.8 + f) * 0.018; e.rotation.y = a + Math.sin(t * 0.35 + f) * 0.03; }); }
  const cb = H('cuero', { color: 0xd08a5c }), jin = tela(0x3a6a80), cabs = [...W.bloque(12.8, -14.6, 5, 3, 2.3, 0.78, 1.15, 2.1), ...W.bloque(4.7, -22.0, 7, 1, 0.9, 0.74, 0.95, 2), ...W.bloque(18.6, -23.4, 7, 2, -2.2, 0.74, 1.15, 2.1)]; inst([[G.caballo, cb], [G.jinete, jin]], cabs);
  const mini = H('mini', { tinte: 0x9aa4ac, tinte2: 0x2c5a72, tinte3: 0xb8c0c6, aj: [0, 1.0, 0, 0] }), pi = [G.miniPierna, H('mini', { aj: [0, 0, 0, 1], tinte2: 0xd8ccb4 })]; W.formacion([[G.mini, mini]], pi, W.bloque(17.6, -31, 8, 3, -0.5, 0.62, 0.6, 0.65)); W.marcha(curva([[14, -30], [12, -25], [9.6, -20.5], [8.8, -16], [9.6, -11]]), [[G.mini, mini]], pi, { filas: 9, col: 3, sep: 0.55, desde: 0.02 });
  pendones(k, W, [[1.6, -31.5, 3], [10.2, -33.6, 3]], asta, { color: 0xb02a22, dibujo: loto }); W.bruma(30, -2, -80, 50, 0xffe0b0, 0.4); W.bruma(0, -1, -76, 40, 0xffe0b0, 0.4, -0.4);
  return W;
}
