// Mando de un cerco de bandidos: deja aparecer, esconder y mover cada parte por separado sin tocar su animación de siempre.
// Con g.userData.mando = { partes, ola, tras } se toma el control; con null vuelve a quedar como estaba.
//   partes: nivel de 0 a 1 por nombre (o => nivel también vale). "quieto" es lo fundido, que se hunde en la casilla.
//   ola(x, z): nivel de todo lo que no tiene nombre, según dónde está.
//   tras(t): último retoque del cuadro.

export function conMando(g, animar, k = {}) {
  let hijos = null, puesto = false;
  const nivel = (c, nombre, o, x, z) => {
    const v = c.partes[nombre];
    return Math.max(0.0001, v === undefined ? c.ola(x, z) : typeof v === 'function' ? v(o) : v);
  };
  g.userData.partes = nombre => g.children.filter(o => o.userData.parte === nombre);
  g.userData.animar = (t, dt) => {
    const c = g.userData.mando;
    if (c && !hijos) {
      hijos = g.children.map(o => {
        const quieto = o.isMesh && !o.userData.parte;
        if (quieto && !o.geometry.boundingBox) o.geometry.computeBoundingBox();
        return { o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), hunde: quieto || o.userData.hunde, alto: quieto ? o.geometry.boundingBox.max.y + 0.05 : 0.4, nombre: quieto ? 'quieto' : o.userData.parte };
      });
    }
    // Cada cuadro arranca de la pose original, así lo del anterior no se acumula.
    if (hijos && (c || puesto)) for (const h of hijos) { h.o.position.copy(h.p); h.o.quaternion.copy(h.q); h.o.scale.copy(h.s); if (h.hunde) h.o.visible = true; }
    puesto = !!c;
    k.nivel = c ? (nombre, x, z) => nivel(c, nombre, null, x, z) : null;
    animar(t, dt);
    if (!c) return;
    for (const { o, hunde, alto, nombre } of hijos) {
      if (o.userData.copias) continue;
      const n = nivel(c, nombre, o, o.position.x, o.position.z);
      if (hunde) { o.position.y -= (1 - n) * alto; if (n < 0.01) o.visible = false; } else o.scale.multiplyScalar(n);
    }
    if (c.tras) c.tras(t);
  };
}
