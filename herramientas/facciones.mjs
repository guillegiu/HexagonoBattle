// Versiones livianas de las ilustraciones de los imperios para los menús: el fondo a pantalla completa y el retrato.
// Se vuelve a correr si cambia alguna ilustración: node herramientas/facciones.mjs (necesita ffmpeg).
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

// Centro de la cara y lado del recorte, en una lámina de 640 de ancho.
const CARAS = { egipto: [180, 134, 118], roma: [178, 118, 104], china: [187, 146, 124], maya: [185, 124, 120], india: [180, 126, 100], orcos: [173, 128, 104], muertos: [180, 126, 98], elfos: [182, 124, 96] };
for (const d of ['fondo', 'cara']) mkdirSync(`public/facciones/${d}`, { recursive: true });
for (const [civ, [x, y, l]] of Object.entries(CARAS)) {
  const de = ['-v', 'error', '-y', '-i', `public/facciones/${civ}.jpeg`];
  execFileSync('ffmpeg', [...de, '-vf', 'scale=1920:-2:flags=lanczos', '-c:v', 'libwebp', '-q:v', '80', '-pix_fmt', 'yuv420p', `public/facciones/fondo/${civ}.webp`]);
  const p = v => `iw*${v}/640`;
  execFileSync('ffmpeg', [...de, '-vf', `crop=${p(l * 0.9)}:${p(l)}:${p(x - l * 0.45)}:${p(y - l / 2)},scale=234:260:flags=lanczos`, '-c:v', 'libwebp', '-q:v', '86', '-pix_fmt', 'yuv420p', `public/facciones/cara/${civ}.webp`]);
}
