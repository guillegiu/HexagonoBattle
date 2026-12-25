// Dónde se para la cámara para que entre lo importante, sea cual sea la forma del marco.
// enc: { mira, radio (lo que tiene que entrar) o lejos, alto, giro, vueltas (radianes por segundo) o vaiven, fov }. mano: lo que giró la persona.
export function camara(cam, enc, t, w, h, mano = null) {
  const a = w / h, fov = enc.fov || 28, tg = Math.tan(fov * Math.PI / 360);
  const d = (enc.radio ? enc.radio / tg / Math.min(1, a * 0.96) * 1.04 : enc.lejos * Math.max(1, 1.35 / a)) * (mano ? mano.zoom : 1);
  const g = enc.giro + (mano ? mano.giro : 0) + (enc.vueltas ? t * enc.vueltas : enc.vaiven ? Math.sin(t * 0.5) * enc.vaiven : 0);
  const alto = Math.max(0.02, Math.min(1.45, enc.alto + (mano ? mano.alto : 0))), [x, y, z] = enc.mira;
  cam.fov = fov; cam.aspect = a; cam.near = Math.max(0.05, d * 0.02); cam.far = 220;
  cam.position.set(x + Math.sin(g) * Math.cos(alto) * d, y + Math.sin(alto) * d, z + Math.cos(g) * Math.cos(alto) * d);
  cam.lookAt(x, y, z); cam.updateProjectionMatrix();
}
