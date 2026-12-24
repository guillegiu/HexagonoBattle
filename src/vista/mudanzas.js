// Mudanzas: cómo se va cada tipo de amenaza de una casilla y cómo llega a la otra. Se usan en las partidas y se pueden ver en Assets.
// Cada una tiene tres tramos (sale, viaja, entra) que van de 0 a 1.

import * as THREE from 'three';

const ALTO = 0.2, PI = Math.PI;
const lim = v => Math.max(0, Math.min(1, v));
const suave = v => { v = lim(v); return v * v * (3 - 2 * v); };
const tramo = (v, a, b) => suave((v - a) / (b - a));
const rebote = v => { v = lim(v); const c = 1.9; return v <= 0 ? 0 : 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2); };
// Frente que avanza: 0 donde todavía no llegó y 1 donde ya pasó.
const frente = (p, s, ancho = 0.3) => lim((p * (1 + ancho) - s) / ancho);
const azar = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

// Muchas copias en una sola llamada de dibujo, en coordenadas del tablero.
function lote(x, geo, mat, n) {
  const im = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  im.frustumCulled = false;
  x.capa.add(im);
  return fn => {
    for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(0.0001); fn(o, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.instanceMatrix.needsUpdate = true;
  };
}
const plano = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
const mate = (color, mas = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true, ...mas });
const esfera = (d = 1) => new THREE.IcosahedronGeometry(1, d);
const moneda = () => new THREE.CylinderGeometry(0.03, 0.03, 0.01, 10);
const dorado = () => mate(0xf2c23a, { metalness: 0.5, roughness: 0.35, emissive: 0x6a4a08 });

// Lo común a casi todas: el símbolo se va primero y vuelve al final; el suelo teñido se borra y se pinta.
function basico(x, s, e, { cuando = 0.55 } = {}) {
  const p = x.c.partes;
  p.senal = e > 0 ? rebote((e - cuando) / (1 - cuando)) : 1 - tramo(s, 0, 0.3);
  p.manto = e > 0 ? tramo(e, 0, 0.4) : 1 - tramo(s, 0.55, 1);
  p.quieto = e > 0 ? rebote(e / 0.6) : 1 - tramo(s, 0.3, 1);
}
// Un grupo que cruza el tablero a los saltos, uno detrás del otro.
function tropa(x, os, v, { retraso, alto, largoSalto }) {
  const saltos = Math.max(2, Math.round(x.largo / largoSalto));
  os.forEach((o, i) => {
    const u = lim(v * (1 + retraso * (os.length - 1)) - i * retraso), h = o.position;
    if (v >= 1 || u <= 0) return;
    const y = h.y * Math.abs(2 * u - 1) + Math.abs(Math.sin(u * saltos * PI)) * alto;
    o.position.set(x.de.x + h.x + x.dx * u - x.b.position.x, y, x.de.z + h.z + x.dz * u - x.b.position.z);
    o.rotation.set(-Math.cos(u * saltos * PI * 2) * 0.12, x.rumbo, 0);
    // Crecen mientras cruzan, para que se los pueda seguir desde lejos.
    o.scale.multiplyScalar(1 + 0.8 * Math.min(1, Math.min(u, 1 - u) * 7));
  });
}
// Rastro de cosas que caen por el camino, rebotan y desaparecen al final.
function rastro(poner, x, v, e, y0, tam = 1) {
  poner((o, i) => {
    const u = 0.06 + azar(i) * 0.86, k = (v - u) * 5;
    if (k <= 0) return;
    const p = x.punto(u), c = Math.min(1, k), bote = k > 1 ? Math.abs(Math.sin(Math.min(2, k - 1) * PI / 2 * 2)) * 0.1 / k : 0;
    o.position.set(p.x + (azar(i + 50) - 0.5) * 0.5, ALTO + 0.04 + y0 * (1 - c * c) + bote, p.z + (azar(i + 90) - 0.5) * 0.5);
    o.rotation.set(k < 1 ? k * 9 : 0.2, i, k < 1 ? k * 5 : 0);
    o.scale.setScalar(tam * (1 - tramo(e, 0.3, 0.8)) + 0.0001);
  });
}

export { lote, lim, suave, tramo, rebote, azar, plano, mate, esfera };

const MUDANZAS = {
  actual: {
    nombre: 'Bandidos', tiempos: [0.8, 1.5, 1.1],
    nota: 'La empalizada se clava en el suelo, los tres bandidos cruzan la isla a los saltos con su estandarte y levantan el cerco de nuevo.',
    armar(x) {
      const banda = x.b.userData.partes('bandido');
      const polvo = lote(x, esfera(), plano(0xd8c49a, 0.5), 24);
      return (s, v, e) => {
        basico(x, s, e);
        // Las estacas bajan y suben una tras otra, dando la vuelta.
        x.c.partes.cerco = o => { const g = (Math.atan2(o.position.z, o.position.x) + PI) / (2 * PI); return e > 0 ? rebote(frente(e * 1.3, g, 0.35)) : 1 - frente(s, g, 0.35); };
        x.c.partes.bandido = 1;
        x.c.tras = () => tropa(x, banda, v, { retraso: 0.12, alto: 0.5, largoSalto: 0.8 });
        polvo((o, i) => {
          const a = i * 0.785, r = 0.8, k = i < 12 ? s : e, n = i % 12, c = i < 12 ? x.de : x.a;
          if (k <= 0 || k >= 1) return;
          o.position.set(c.x + Math.cos(a + n) * r, ALTO + 0.05 + k * 0.2, c.z + Math.sin(a + n) * r);
          o.scale.setScalar(Math.sin(k * PI) * 0.11);
        });
      };
    },
  },
  goblins: {
    nombre: 'Goblins', tiempos: [0.8, 1.9, 1],
    nota: 'Desarman el cerco y salen a los saltos, en fila, perdiendo monedas del botín por el camino.',
    armar(x) {
      const banda = x.b.userData.partes('goblin'), monedas = lote(x, moneda(), dorado(), 26);
      return (s, v, e) => {
        basico(x, s, e);
        x.c.partes.goblin = 1;
        x.c.ola = () => (e > 0 ? tramo(e, 0.4, 0.8) : 1 - tramo(s, 0, 0.5));
        x.c.tras = () => tropa(x, banda, v, { retraso: 0.09, alto: 0.6, largoSalto: 0.75 });
        rastro(monedas, x, v, e, 0.5);
      };
    },
  },
  incendio: {
    nombre: 'Incendio', tiempos: [1.7, 0.8, 1.7],
    nota: 'Las llamas se apagan una por una y dejan humo. Unas chispas saltan a la casilla elegida y el fuego se prende desde el centro hacia los bordes.',
    armar(x) {
      const humo = lote(x, esfera(), plano(0x3a3532, 0.45), 30), brasas = lote(x, esfera(0), plano(0xffb52a), 16), cola = lote(x, esfera(0), plano(0xff6a14, 0.7), 60);
      const fogonazo = lote(x, new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), plano(0xffd070, 0.7), 1);
      const chispa = (i, u) => { const a = i * 2.4, r = 0.3 * Math.sqrt(i / 16), p = x.punto(u, 1.1 + azar(i) * 0.7); p.x += Math.cos(a) * r; p.z += Math.sin(a) * r; return p; };
      const cuando = (i, v) => lim(v * 1.25 - azar(i + 9) * 0.25);
      return (s, v, e, t) => {
        basico(x, s, e, { cuando: 0.65 });
        const apaga = lim(s / 0.75);
        // Se apaga desde el fondo hacia el lado al que se va; se prende del centro para afuera.
        x.c.ola = (px, pz) => (e > 0 ? rebote(frente(e / 0.75, Math.hypot(px, pz), 0.35)) : 1 - suave(frente(apaga, ((px * x.dx + pz * x.dz) / x.largo + 0.95) / 1.9, 0.22)));
        x.c.partes.quieto = e > 0 ? tramo(e, 0, 0.4) : 1 - tramo(s, 0.6, 1);
        x.c.partes.manto = e > 0 ? tramo(e, 0, 0.5) : 1 - tramo(s, 0.7, 1);
        humo((o, i) => {
          const a = i * 2.4, r = 0.8 * Math.sqrt(i / 30), px = Math.cos(a) * r, pz = Math.sin(a) * r;
          const nace = 0.05 + 0.6 * ((px * x.dx + pz * x.dz) / x.largo + 0.95) / 1.9, k = ((s + v * 0.5) - nace) / 0.6;
          if (k <= 0 || k >= 1) return;
          o.position.set(x.de.x + px + Math.sin(k * 4 + i) * 0.06, ALTO + 0.12 + k * 0.9, x.de.z + pz);
          o.scale.setScalar((0.05 + k * 0.13) * (1 - k * k));
        });
        const vuela = v > 0 && e < 0.12;
        brasas((o, i) => { if (!vuela) return; const u = cuando(i, v); o.position.copy(chispa(i, u)); o.rotation.set(t * 9 + i, t * 7, 0); o.scale.setScalar(0.045 * (1 - e / 0.12) * Math.min(1, u * 12)); });
        cola((o, i) => { if (!vuela) return; const j = i % 15, u = cuando(j, v) - 0.035 * (1 + Math.floor(i / 15)); if (u <= 0) return; o.position.copy(chispa(j, u)); o.scale.setScalar(0.03 * (1 - Math.floor(i / 15) * 0.2) * (1 - e / 0.12)); });
        fogonazo(o => { if (e <= 0 || e > 0.25) return; o.position.set(x.a.x, ALTO + 0.03, x.a.z); o.scale.setScalar(Math.sin((e / 0.25) * PI) * 0.8); });
      };
    },
  },
  dragon: {
    nombre: 'Dragón', tiempos: [0.9, 1.6, 1.5],
    nota: 'Deja de dar vueltas, toma altura y cruza la isla tirando chispas. Al llegar baja en picada con un anillo de fuego y vuelve a sobrevolar.',
    armar(x) {
      const chispas = lote(x, esfera(0), plano(0xff8a1a), 26);
      const anillo = lote(x, new THREE.ConeGeometry(0.5, 1, 6).translate(0, 0.5, 0), plano(0xff7a1a), 26), centro = lote(x, new THREE.ConeGeometry(0.3, 0.65, 6).translate(0, 0.32, 0), plano(0xffe06a), 26);
      return (s, v, e, t) => {
        basico(x, s, e);
        const p = x.c.partes, sube = tramo(s, 0.35, 1), baja = tramo(e, 0, 0.32), w = suave(v), recto = tramo(s, 0, 0.75) * (1 - tramo(e, 0.3, 1));
        p.dragon = 1;
        x.c.ola = () => (e > 0 ? tramo(e, 0.35, 0.8) : 1 - tramo(s, 0, 0.5));
        x.b.userData.recto = recto;
        // Al viajar va solo el dragón: lo demás ya se hundió en su casilla.
        x.c.tras = () => {
          for (const d of x.b.userData.partes('dragon')) {
            d.position.x += x.de.x + x.dx * w - x.b.position.x;
            d.position.z += x.de.z + x.dz * w - x.b.position.z;
            d.position.y += sube * (1 - baja) * 0.35 + Math.sin(v * PI) * 0.35 - Math.sin(lim(e / 0.5) * PI) * 0.3;
            d.rotation.y += Math.atan2(Math.sin(x.rumbo), Math.cos(x.rumbo)) * recto;
            d.scale.multiplyScalar(1 + Math.sin(v * PI) * 0.35);
          }
        };
        rastro(chispas, x, v, e, 1.1, 0.03);
        const k = (e - 0.2) / 0.4, fuego = (alto) => (o, i) => { if (k <= 0 || k >= 1) return; const a = (i / 26) * PI * 2, r = 0.25 + k * 0.6; o.position.set(x.a.x + Math.cos(a) * r, ALTO, x.a.z + Math.sin(a) * r); o.rotation.y = i; o.scale.set(0.22, alto * Math.sin(k * PI) * (0.8 + azar(i + Math.floor(t * 14)) * 0.5), 0.22); };
        anillo(fuego(0.42)); centro(fuego(0.42));
      };
    },
  },
  toxica: {
    nombre: 'Nube tóxica', tiempos: [1, 2, 1.2],
    nota: 'La nube con su calavera se despega y flota hasta la otra casilla, goteando ácido por donde pasa. Al llegar brotan los charcos y los barriles.',
    armar(x) {
      const gotas = lote(x, esfera(), mate(0x9dff2a, { emissive: 0x5aa010 }), 40), vaho = lote(x, esfera(), plano(0x9ad83a, 0.3), 26);
      return (s, v, e) => {
        basico(x, s, e);
        const w = suave(v), flota = tramo(s, 0.4, 1) * (1 - tramo(e, 0, 0.4));
        x.c.partes.nube = 1 - flota * 0.16;
        x.c.ola = (px, pz) => (e > 0 ? rebote(frente(e / 0.8, Math.hypot(px, pz), 0.4)) : 1 - tramo(s, 0.1, 0.7));
        x.b.position.set(x.de.x + x.dx * w - (x.dz / x.largo) * Math.sin(v * PI * 3) * 0.16, ALTO + flota * 0.22 + Math.sin(v * PI * 4) * 0.05, x.de.z + x.dz * w + (x.dx / x.largo) * Math.sin(v * PI * 3) * 0.16);
        gotas((o, i) => {
          const u = 0.04 + azar(i) * 0.92, k = (v - u) * 6, p = x.punto(u);
          if (k <= 0) return;
          const c = Math.min(1, k), fin = 1 - tramo(e, 0.2, 0.7), m = c >= 1;
          o.position.set(p.x + (azar(i + 50) - 0.5) * 0.8, ALTO + 0.012 + 0.7 * (1 - c * c), p.z - 0.2 * (1 - c) + (azar(i + 90) - 0.5) * 0.7);
          o.scale.set(m ? 0.06 : 0.018, m ? 0.008 : 0.034, m ? 0.05 : 0.018).multiplyScalar(fin + 0.0001);
        });
        vaho((o, i) => { const u = i / 26, k = (v - u) * 2.2; if (k <= 0 || k >= 1) return; const p = x.punto(u); o.position.set(p.x + Math.sin(i * 5) * 0.3, ALTO + 0.35 + k * 0.4, p.z + Math.cos(i * 7) * 0.25); o.scale.setScalar(Math.sin(k * PI) * 0.16); });
      };
    },
  },
  aranas: {
    nombre: 'Arañas', tiempos: [1.1, 2, 1.1],
    nota: 'La reina lanza un hilo hasta la otra casilla y cruza colgada, con las crías atrás. Al llegar tejen la tela de nuevo.',
    armar(x) {
      const reina = x.b.userData.partes('reina'), crias = x.b.userData.partes('cria'), todas = [...reina, ...crias], N = 26;
      const hilo = lote(x, new THREE.CylinderGeometry(0.009, 0.009, 1, 4).rotateX(PI / 2), plano(0xf4f0ff), N);
      const punto = u => { const p = x.punto(u, -0.16); p.y = ALTO + 0.98 - Math.sin(u * PI) * 0.16; return p; };
      return (s, v, e, t) => {
        basico(x, s, e);
        const p = x.c.partes, sale = tramo(s, 0.35, 1), junta = tramo(e, 0, 0.35), sube = tramo(s, 0.6, 1);
        p.reina = p.cria = 1;
        p.quieto = e > 0 ? rebote((e - 0.15) / 0.6) : 1 - tramo(s, 0.1, 0.7);
        x.c.ola = () => 1;
        hilo((o, i) => { const u0 = Math.max(i / N, junta), u1 = Math.min((i + 1) / N, sale); if (u1 <= u0) return; const a = punto(u0), b = punto(u1); o.position.lerpVectors(a, b, 0.5); o.lookAt(b); o.scale.set(1, 1, a.distanceTo(b)); });
        x.c.tras = () => todas.forEach((o, i) => {
          const u = lim(v * 1.5 - i * 0.1), cuelga = e > 0 ? 1 - tramo(e, 0.02 + i * 0.04, 0.28 + i * 0.04) : sube;
          if (cuelga <= 0) return;
          const q = punto(e > 0 ? 1 : u * 0.92 + i * 0.012), h = o.position;
          h.set(h.x + (q.x - x.b.position.x - h.x) * cuelga, h.y + (q.y - ALTO - h.y) * cuelga, h.z + (q.z - x.b.position.z - h.z) * cuelga);
          o.scale.multiplyScalar(1 + cuelga * (i ? 0.9 : 0.25));
          // Cuelgan patas arriba, balanceándose.
          o.rotation.set(0, o.rotation.y + (x.rumbo - o.rotation.y) * cuelga, cuelga * (PI + Math.sin(t * 9 + i) * 0.18), 'YXZ');
        });
      };
    },
  },
  lobos: {
    nombre: 'Lobos', tiempos: [1.1, 1.6, 1],
    nota: 'El jefe aúlla y la manada sale corriendo tras él, a grandes zancadas, hasta rodear el nuevo número.',
    armar(x) {
      const manada = [...x.b.userData.partes('jefe'), ...x.b.userData.partes('lobo')], polvo = lote(x, esfera(), plano(0xcfc6b0, 0.45), 40);
      return (s, v, e, t) => {
        basico(x, s, e);
        x.c.partes.quieto = e > 0 ? rebote(e / 0.6) : 1 - tramo(s, 0.6, 1);
        x.c.partes.lobo = x.c.partes.jefe = 1;
        x.c.ola = () => 1;
        x.c.tras = () => {
          const aulla = Math.sin(tramo(s, 0, 0.35) * PI / 2) * (1 - tramo(s, 0.65, 0.9));
          const jefe = manada[0].userData.partes; if (jefe && aulla > 0) jefe.cab.rotation.x = -0.95 * aulla;
          // La roca se hunde: el jefe baja con ella.
          manada[0].position.y *= x.c.partes.quieto > 1 ? 1 : x.c.partes.quieto;
          if (v > 0 && v < 1) manada.forEach((o, i) => { const q = o.userData.partes; if (!q) return; q.patas.forEach((p, j) => { p.rotation.x = Math.sin(t * 17 + i + (j < 2 ? 0 : 2.4)) * 0.95; }); q.cab.rotation.set(0.1, 0, 0); });
          else if (e > 0) manada.forEach((o, i) => { if (i === 0 || i > 3) o.userData.partes.patas.forEach(p => { p.rotation.x = 0; }); });
          tropa(x, manada, v, { retraso: 0.08, alto: 0.42, largoSalto: 1.15 });
        };
        polvo((o, i) => { const u = i / 40, k = (v * 1.2 - u) * 4; if (k <= 0 || k >= 1) return; const p = x.punto(u); o.position.set(p.x + (azar(i) - 0.5) * 0.7, ALTO + 0.06 + k * 0.22, p.z + (azar(i + 9) - 0.5) * 0.7); o.scale.setScalar(Math.sin(k * PI) * 0.1); });
      };
    },
  },
  tormenta: {
    nombre: 'Tormenta', tiempos: [0.8, 2, 1.2],
    nota: 'El nubarrón avanza lloviendo, con rayos que caen por el camino. Anuncia la llegada con un rayo enorme.',
    armar(x) {
      const rayo = lote(x, new THREE.CylinderGeometry(1, 1, 1, 5), plano(0xfff6c0), 9), halo = lote(x, new THREE.CylinderGeometry(1, 1, 1, 6), plano(0x9ad0ff, 0.35), 9);
      const luz = lote(x, new THREE.CircleGeometry(1, 32).rotateX(-PI / 2), plano(0xfff6c8, 0.75), 1);
      const nudo = i => new THREE.Vector3(x.a.x + (i ? Math.sin(i * 2.3) * 0.24 : 0), ALTO + i * 0.5, x.a.z + (i ? Math.cos(i * 3.1) * 0.12 : 0));
      const eje = new THREE.Vector3(0, 1, 0);
      return (s, v, e) => {
        basico(x, s, e);
        const w = suave(v), p = x.c.partes, flota = tramo(s, 0.3, 1) * (1 - tramo(e, 0, 0.4));
        p.manto = 1 - flota * 0.45;
        p.nube = 1; p.rayo = 1;
        x.c.ola = () => 1;
        x.b.position.set(x.de.x + x.dx * w, ALTO, x.de.z + x.dz * w);
        x.c.tras = () => { for (const n of x.b.userData.partes('nube')) if (!n.userData.copias) { n.position.y += flota * 0.22; n.rotation.z = -Math.sign(x.dx || 1) * Math.sin(v * PI) * 0.12; } };
        const k = e / 0.28, on = k > 0 && k < 1 && !(k > 0.35 && k < 0.5), g = 1 - k * 0.6;
        const tira = grosor => (o, i) => { if (!on) return; const a = nudo(i), b = nudo(i + 1); o.position.lerpVectors(a, b, 0.5); o.quaternion.setFromUnitVectors(eje, b.clone().sub(a).normalize()); o.scale.set(grosor * g, a.distanceTo(b) * 1.04, grosor * g); };
        rayo(tira(0.035)); halo(tira(0.1));
        luz(o => { if (!on) return; o.position.set(x.a.x, ALTO + 0.03, x.a.z); o.scale.setScalar(0.92 * g); });
      };
    },
  },
  tornado: {
    nombre: 'Tornado', tiempos: [0.7, 2.2, 1.1],
    nota: 'El embudo se despega, crece y cruza la isla en zigzag levantando tierra y tablones, hasta clavarse en la otra casilla.',
    armar(x) {
      const tierra = lote(x, new THREE.DodecahedronGeometry(1), mate(0x7a6446), 60), tablas = lote(x, new THREE.BoxGeometry(0.16, 0.016, 0.04), mate(0x7a5a38), 18);
      const polvo = lote(x, esfera(1), plano(0xc2ac88, 0.38), 34), l = x.largo || 1, nx = -x.dz / l, nz = x.dx / l;
      const donde = v => { const w = suave(v), c = Math.sin(w * PI * 3) * 0.42 * Math.sin(w * PI); return [x.de.x + x.dx * w + nx * c, x.de.z + x.dz * w + nz * c]; };
      return (s, v, e, t) => {
        basico(x, s, e);
        const [px, pz] = donde(v), fuerza = tramo(s, 0.2, 1) * (1 - tramo(e, 0.1, 0.8));
        x.c.partes.tornado = 1;
        x.b.position.set(px, ALTO, pz);
        x.c.tras = () => { for (const n of x.b.userData.partes('tornado')) n.scale.multiplyScalar(1 + fuerza * 0.32); };
        // La tierra salta por donde va pasando y queda desparramada hasta que llega.
        tierra((o, i) => {
          const u = (i + 0.5) / 60, k = (v - u) * 6; if (k <= 0) return;
          const [cx, cz] = donde(u), a = i * 2.4, r = 0.1 + Math.min(1, k) * (0.18 + azar(i) * 0.26);
          o.position.set(cx + Math.cos(a - k) * r, ALTO + (k < 1 ? Math.sin(k * PI) * (0.35 + azar(i + 5) * 0.4) : 0.012), cz + Math.sin(a - k) * r);
          o.rotation.set(i + Math.min(1, k) * 6, i * 2, 0); o.scale.setScalar((0.022 + azar(i + 9) * 0.03) * (1 - tramo(e, 0.2, 0.8)) + 0.0001);
        });
        tablas((o, i) => {
          if (fuerza < 0.02) return;
          const a = -t * 5 + i * 2.4, h = (t * 0.5 + i / 18) % 1, r = 0.22 + h * 0.55;
          o.position.set(px + Math.cos(a) * r, ALTO + 0.1 + h * 1.25, pz + Math.sin(a) * r); o.rotation.set(t * 6 + i, a, t * 4); o.scale.setScalar(fuerza * Math.sin(h * PI));
        });
        polvo((o, i) => {
          const h = (t * 0.9 + i / 34) % 1, a = i * 2.4 - t * 2.5, r = 0.2 + h * 0.55, f = Math.max(fuerza, e > 0 ? Math.sin(tramo(e, 0, 0.6) * PI) : 0);
          o.position.set(px + Math.cos(a) * r, ALTO + 0.05 + h * 0.2, pz + Math.sin(a) * r); o.scale.setScalar(0.13 * f * Math.sin(h * PI) + 0.0001);
        });
      };
    },
  },
  selva: {
    nombre: 'Plantas carnívoras', tiempos: [1.3, 1.4, 1.6],
    nota: 'Las enredaderas se meten bajo tierra. Un surco avanza levantando terrones y brotes, y las plantas revientan en la otra casilla.',
    armar(x) {
      const tierra = lote(x, new THREE.DodecahedronGeometry(1), mate(0x6b4a2c), 70), brotes = lote(x, new THREE.ConeGeometry(0.16, 1, 5).translate(0, 0.5, 0), mate(0x5fa83c), 44);
      return (s, v, e, t) => {
        basico(x, s, e, { cuando: 0.65 });
        x.c.partes.quieto = e > 0 ? rebote(e / 0.7) : 1 - tramo(s, 0.15, 0.95);
        x.c.ola = (px, pz) => { const r = Math.hypot(px, pz); return e > 0 ? rebote(frente(e / 0.85, r, 0.5)) : 1 - suave(frente(s, 1 - r, 0.4)); };
        const cruce = (i, n) => { const u = (i + 0.5) / n, p = x.punto(u); return [p.x + (azar(i) - 0.5) * 0.36, p.z + (azar(i + 70) - 0.5) * 0.36, u]; };
        const fin = 1 - tramo(e, 0.2, 0.7);
        tierra((o, i) => {
          if (i >= 50) { // La tierra que salta cuando revientan.
            const k = e / 0.45, a = i * 2.4; if (k <= 0 || k >= 1) return;
            o.position.set(x.a.x + Math.cos(a) * k * 1.05, ALTO + Math.sin(k * PI) * (0.5 + azar(i) * 0.5), x.a.z + Math.sin(a) * k * 1.05); o.rotation.set(k * 6, i, k * 4); o.scale.setScalar(0.055 * (1 - k * 0.5)); return;
          }
          const [px, pz, u] = cruce(i, 50), k = (v * 1.1 - u) * 7; if (k <= 0) return;
          const lomo = Math.exp(-Math.pow(k - 0.8, 2) * 1.6);
          o.position.set(px, ALTO + lomo * 0.2, pz); o.rotation.set(i + k * (lomo > 0.1 ? 0.5 : 0), i * 2, 0); o.scale.setScalar((0.045 + azar(i) * 0.04) * Math.min(1, k * 2) * fin + 0.0001);
        });
        brotes((o, i) => { const [px, pz, u] = cruce(i + 100, 44).map((n, j) => (j === 2 ? (i + 0.5) / 44 : n)), p = x.punto(u), k = (v * 1.1 - u) * 4; if (k <= 0) return; o.position.set(p.x + (azar(i) - 0.5) * 0.5, ALTO, p.z + (azar(i + 30) - 0.5) * 0.5); o.rotation.set(Math.sin(t * 5 + i) * 0.25, i, Math.cos(i * 3) * 0.4); const h = 0.3 * rebote(k) * fin; o.scale.set(h, h, h); });
      };
    },
  },
  helada: {
    nombre: 'Témpano de hielo', tiempos: [1, 1.9, 1.3],
    nota: 'Se congela un puente en el aire, el témpano se desliza por encima con los pingüinos detrás y cae en la otra casilla salpicando.',
    armar(x) {
      const pinguinos = x.b.userData.partes('pinguino'), N = 34;
      const puente = lote(x, new THREE.CylinderGeometry(0.34, 0.26, 0.07, 6), mate(0xbfeaff, { roughness: 0.2, emissive: 0x2a8cc8, emissiveIntensity: 0.35 }), N), agua = lote(x, esfera(), mate(0xc8f0ff, { emissive: 0x3a90c0, emissiveIntensity: 0.4 }), 44);
      const altura = 0.75, incl = u => -Math.atan2(Math.cos(u * PI) * PI * altura, x.largo);
      return (s, v, e, t) => {
        basico(x, s, e);
        const p = x.c.partes, w = suave(v), sube = tramo(s, 0.4, 1), cae = tramo(e, 0, 0.18), chico = sube * (1 - tramo(e, 0, 0.3));
        p.tempano = 1 - chico * 0.42;
        p.pinguino = 1;
        x.c.ola = (px, pz) => (e > 0 ? rebote(frente((e - 0.15) / 0.7, Math.hypot(px, pz), 0.4)) : 1 - tramo(s, 0, 0.5));
        const q = x.punto(w, altura), golpe = e > 0.18 && e < 0.45 ? Math.sin(((e - 0.18) / 0.27) * PI) * (1 - e) : 0;
        x.b.position.set(q.x, q.y + sube * (1 - cae) * 0.2 - golpe * 0.12, q.z);
        const libre = sube * (1 - tramo(e, 0.05, 0.3));
        x.c.tras = () => {
          for (const g of x.b.userData.partes('tempano')) { g.position.z += 0.2 * chico; g.rotation.z += Math.sin(v * PI * 5) * 0.09; }
          // Los pingüinos van resbalando de panza, un poco más atrás.
          pinguinos.forEach((o, i) => {
            const u = lim(v * 1.35 - 0.17 - i * 0.17), m = e > 0 ? 1 - tramo(e, 0.1, 0.4) : sube, r = x.punto(suave(u), altura), h = o.position;
            if (m <= 0) return;
            const lado = (i ? 1 : -1) * 0.1;
            h.set(h.x + (r.x - (x.dz / x.largo) * lado - x.b.position.x - h.x) * m, h.y + (r.y + 0.09 + Math.sin(m * PI) * 0.4 - x.b.position.y - h.y) * m, h.z + (r.z + (x.dx / x.largo) * lado - x.b.position.z - h.z) * m);
            o.rotation.y += Math.sin(t * 6 + i * 2) * 0.5 * libre;
          });
        };
        puente((o, i) => {
          const u = (i + 0.5) / N, nace = rebote((tramo(s, 0.2, 1) * 0.35 + v * 1.2 - u) * 6), muere = 1 - tramo(v * 1.35 + e * 1.2 - u - 0.75, 0, 0.35), n = nace * muere;
          if (n <= 0) return;
          const r = x.punto(u, altura); o.position.set(r.x, r.y - 0.02 - (1 - muere) * 0.3, r.z); o.rotation.set(0, x.rumbo, 0); o.rotateX(incl(u)); o.scale.setScalar(n);
        });
        agua((o, i) => { const k = (e - 0.16) / 0.42, a = i * 2.4, r = 0.35 + azar(i) * 0.65; if (k <= 0 || k >= 1) return; o.position.set(x.a.x + Math.cos(a) * r * (0.4 + k), ALTO + Math.sin(k * PI) * (0.35 + azar(i + 7) * 0.6), x.a.z + Math.sin(a) * r * (0.4 + k)); o.scale.setScalar(0.035 * (1 - k * 0.6)); });
      };
    },
  },
};

export const LISTA_MUDANZAS = Object.entries(MUDANZAS).map(([id, m]) => ({ id, nombre: m.nombre, nota: m.nota }));

// Lleva el cerco b de una casilla a otra. m es el mundo; de y a, los centros { x, z }.
// Devuelve cortar(), que lo deja de una vez en su lugar final.
export function mudar(m, b, id, de, a, { suena = () => {}, alTerminar = () => {} } = {}) {
  const M = MUDANZAS[id] || MUDANZAS.actual, dx = a.x - de.x, dz = a.z - de.z, largo = Math.max(0.001, Math.hypot(dx, dz));
  const capa = new THREE.Group(), c = { partes: { senal: 1, manto: 1, quieto: 1 }, ola: () => 1, tras: null };
  const x = { b, c, capa, de, a, dx, dz, largo, rumbo: Math.atan2(dx, dz), punto: (u, alto = 0) => new THREE.Vector3(de.x + dx * u, ALTO + Math.sin(u * PI) * alto, de.z + dz * u) };
  const [ds, dv0, de0] = M.tiempos, dv = dv0 * (0.7 + 0.3 * Math.min(2, largo / 3.5)), dura = ds + dv + de0;
  m.piezas.add(capa);
  const paso = M.armar(x);
  let sono = -1, lista = false;
  const fin = () => {
    if (lista) return;
    lista = true;
    b.userData.mando = null;
    b.position.set(a.x, ALTO, a.z);
    b.rotation.set(0, 0, 0);
    b.scale.set(1, 1, 1);
    m.piezas.remove(capa);
    capa.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); o.dispose(); } });
    alTerminar();
  };
  b.userData.mando = c;
  m.animar(dura, k => {
    if (lista) return;
    const t = k * dura, s = lim(t / ds), v = lim((t - ds) / dv), e = lim((t - ds - dv) / de0), fase = e > 0 ? 2 : v > 0 ? 1 : 0;
    if (fase > sono) { sono = fase; suena(id, ['sale', 'viaja', 'entra'][fase]); }
    const en = v >= 1 ? a : de;
    b.position.set(en.x, ALTO, en.z);
    if (k < 1) paso(s, v, e, m.tiempo || t); else fin();
  });
  // Cuántos milisegundos faltan para que lleguen.
  const llegan = performance.now() + dura * 1000;
  fin.falta = () => (lista ? 0 : Math.max(0, llegan - performance.now()));
  return fin;
}
