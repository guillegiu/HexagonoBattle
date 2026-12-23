// Arma revision/editor-sonidos.html: un editor de pistas para los sonidos nuevos, con los audios adentro.
// Uso: node herramientas/sonidos.mjs   (se abre desde Assets > Sonidos > Editar o con doble clic)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const juego = path.join(raiz, 'public/sonidos'), originales = path.join(raiz, '../sonidos_hexagono');

const audios = {};
const leer = (clave, archivo, grupo) => { audios[clave] = { grupo, b64: fs.readFileSync(archivo).toString('base64') }; };
for (const dir of [originales, path.join(originales, 'usados')]) {
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mp3'))) leer(f.slice(0, -4), path.join(dir, f), 'Originales');
}
// Lo generado con ElevenLabs, sin editar: es la pista de partida de cada propuesta.
const generados = path.join(originales, 'propuestas');
if (fs.existsSync(generados)) for (const f of fs.readdirSync(generados).filter(x => x.endsWith('.mp3'))) leer(f.slice(0, -4), path.join(generados, f), 'ElevenLabs');
for (const f of fs.readdirSync(juego).filter(x => /^(bandido|hex|res|puerto)-|^(impacto|magia|logro)\.mp3$/.test(x))) leer(f.slice(0, -4), path.join(juego, f), 'En el juego');

// El de la pradera común, con un nombre que se entienda en la lista.
leer('oveja_original', path.join(juego, 'res-carne.mp3'), 'Originales');

// Cada sonido del juego y las pistas con las que se armó. ini: en qué segundo entra.
// Con true al final, la pista es nueva: todavía no está en el sonido del juego.
const sonidos = [
  ['bandido-goblins', 'Goblins', [['bandido_goblin_1', 0], ['bandido_goblin_2', 0.12]]],
  ['bandido-incendio', 'Incendio', [['fuego_amenaza', 0]]],
  ['bandido-toxica', 'Nube tóxica', [['bandido_toxica', 0]]],
  ['bandido-aranas', 'Arañas', [['bandido_spiders', 0]]],
  ['bandido-lobos', 'Lobos', [['bandido_lobos', 0]]],
  ['bandido-selva', 'Plantas carnívoras', [['bandido_planta_carnivora', 0], ['gigantye plants 2', 0, true]]],
  ['bandido-tornado', 'Tornado', [['eleven-bandido-tornado-4', 0]]],
  ['hex-corral', 'Corral', [['chickenhexagon_sound', 0]]],
  ['hex-zombis', 'Ovejas zombi', [['zombiessheephexangon', 0], ['oveja_original', 0, true]]],
  // Hechos con ElevenLabs.
  ...[
    ['bandido-dragon', 'Dragón'], ['bandido-tormenta', 'Tormenta'], ['bandido-helada', 'Témpano de hielo'],
    ['hex-cerezos', 'Cerezos japoneses'], ['hex-halloween', 'Bosque de Halloween'], ['hex-nevado', 'Bosque nevado'], ['hex-otono', 'Bosque de otoño'],
    ['hex-alfareria', 'Taller de alfarero'], ['hex-canon', 'Cañón rojo'], ['hex-volcanico', 'Barro volcánico'], ['hex-pantano', 'Pantano'],
    ['hex-maiz', 'Maizal'], ['hex-bambu', 'Bambuzal con pandas'], ['hex-girasoles', 'Girasoles'], ['hex-calabazar', 'Calabazar de Halloween'], ['hex-arrozal', 'Arrozal en terrazas'],
    ['hex-chanchos', 'Chanchos en el barro'], ['hex-unicornios', 'Pradera de unicornios'], ['hex-llamas', 'Llamas andinas'],
    ['hex-cristales', 'Cristales mágicos'], ['hex-volcan', 'Volcán en erupción'], ['hex-mina', 'Mina de oro'], ['hex-glaciar', 'Glaciar con pingüinos'],
    ['hex-agujero', 'Agujero negro'], ['hex-movedizas', 'Arenas movedizas'], ['hex-oasis', 'Oasis'], ['hex-ovni', 'Plato volador'], ['hex-gusano', 'Gusano gigante'],
  ].map(([id, nombre]) => [id, nombre, [['eleven-' + id, 0]]]),
].map(([id, nombre, pistas, propuesta]) => ({ id, nombre, propuesta, pistas: pistas.map(([a, ini, nueva]) => ({ a, ini, nueva })) }));
for (const s of sonidos) for (const p of s.pistas) if (!audios[p.a]) throw new Error(`Falta el original ${p.a}.mp3`);

const plantilla = fs.readFileSync(path.join(raiz, 'herramientas/sonidos-plantilla.html'), 'utf8');
const salida = path.join(raiz, 'revision/editor-sonidos.html');
fs.mkdirSync(path.dirname(salida), { recursive: true });
fs.writeFileSync(salida, plantilla.replace('/*DATOS*/', () => `const AUDIOS = ${JSON.stringify(audios)};\nconst SONIDOS = ${JSON.stringify(sonidos)};`));
console.log(`${salida} (${Math.round(fs.statSync(salida).size / 1024)} KB, ${Object.keys(audios).length} audios)`);
