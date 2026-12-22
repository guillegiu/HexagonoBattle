// Ilustraciones de los imperios hechas con la API de Gemini.
//
// Nada entra al juego sin aprobación: lo generado queda en revision/ y recién
// pasa a public/ con "incorporar".
//
//   node herramientas/imagenes.mjs lista                  qué falta y cuánto costaría (no gasta)
//   node herramientas/imagenes.mjs generar <nombre...>    genera las nombradas (ej: facciones/orcos)
//   node herramientas/imagenes.mjs generar --civ elfos    todas las que faltan de un imperio
//   node herramientas/imagenes.mjs generar --todas        todas las que faltan
//   node herramientas/imagenes.mjs generar ... --rehacer  vuelve a hacer una que ya está pendiente
//   node herramientas/imagenes.mjs incorporar <nombre...> | --todas    pasa las aprobadas a public/
//   node herramientas/imagenes.mjs descartar <nombre...>  saca una pendiente (va a revision/descartadas)
//
// La clave se lee de .env.local (GEMINI_API_KEY=...), que git ignora. Nunca se imprime.
// Opcionales en .env.local: GEMINI_MODELO, GEMINI_PRECIO_1K, GEMINI_PRECIO_2K (dólares por imagen).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(RAIZ, 'public');
const PEND = path.join(RAIZ, 'revision'); // todo junto, sin subcarpetas: cartas-caballero-orcos.png
const plano = it => it.nombre.replace('/', '-');
const URL_API = 'https://generativelanguage.googleapis.com/v1beta/interactions';

function leerEnv() {
  const f = path.join(RAIZ, '.env.local');
  const env = {};
  if (!fs.existsSync(f)) return env;
  for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return env;
}
const ENV = leerEnv();
const MODELO = ENV.GEMINI_MODELO || 'gemini-nano-banana-3';
const PRECIO = { '1K': Number(ENV.GEMINI_PRECIO_1K || 0.0336), '2K': Number(ENV.GEMINI_PRECIO_2K || 0.0504) };

// Cómo se ve cada imperio. Todo es propio del juego: nada de marcas ni personajes de otros.
const CIVS = {
  orcos: {
    nombre: 'Orcos',
    mundo: 'an orc warrior clan of the wild steppe: green-skinned, tusked orcs in leather, fur and dark iron; '
      + 'hide tents, log halls, spiked palisades, bonfires and war drums; burnt orange banners; bright daylight on a dry grassy steppe',
    montura: 'a huge armored war boar', monumento: 'a towering spiked war totem tower of logs and iron with a great fire burning on top',
    nave: 'rough longships with hide sails and ram prows',
    invento: 'a brutal orc war machine: a wheeled battering ram with a huge boar skull head with tusks, bound in dark iron bands, chains, spikes and hide straps',
    puerto: 'a rugged orc raider cove under rocky cliffs: crooked wooden piers on stilts going out in different directions, spiked log palisades, a watchtower of logs and tusks with a fire beacon on top, longships with hide sails pulled up on the pebble beach, smoke from forges, hide tents and drying racks. Irregular wild coastline, no stone breakwater',
    documento: 'a stretched leather hide painted with clan marks, sealed with a bone and red wax seal with leather cords',
    caravana: 'orc traders leading boar-drawn wagons covered with hides',
  },
  muertos: {
    nombre: 'No-muertos',
    mundo: 'an undead kingdom: skeletons and hooded liches in tattered robes and rusted armor; crypts, gothic chapels and a cathedral '
      + 'with glowing green windows; pale bone white banners; pale overcast daylight, light mist and green lantern glow',
    montura: 'a skeletal horse with green fire in its eyes', monumento: 'a towering dark gothic necromantic monolith, a black stone spire with bone buttresses and skull carvings, with huge glowing green energy crystals embedded in it and floating around its top, and streams of green soul energy spiralling upward',
    nave: 'ghost ships with torn sails and green lanterns',
    invento: 'a necromantic soul engine: a large glass sphere full of swirling green souls and crackling green energy, held in a dark iron and bone frame engraved with runes, with small crystals and tubes feeding it',
    puerto: 'a haunted harbor in a misty bay: jagged black rock jetties and broken bone piers reaching out at odd angles, half-sunken wrecks and tombstones in the shallows, a tall bone lighthouse with a green flame, crypt-like warehouses, ghost ships with torn sails and green lanterns, dark teal water with green glow. Irregular broken coastline, no round breakwater',
    documento: 'a dark aged parchment with a black wax skull seal, a raven quill and a green candle',
    caravana: 'hooded skeleton traders leading wagons drawn by skeletal horses, with green lanterns',
  },
  elfos: {
    nombre: 'Elfos',
    mundo: 'an elven realm of an ancient forest: graceful elves in silver and sky blue robes and light armor; treehouses, white pavilions '
      + 'and slender towers grown into a giant tree; sky blue banners; bright clear daylight and luminous leaves',
    montura: 'a majestic white stag', monumento: 'a giant silver-leaved tree with slender white towers and hanging bridges',
    nave: 'elegant white swan-prowed ships with sky blue sails',
    invento: 'a delicate silver and crystal astrolabe water clock with leaf-shaped gears and living vines',
    puerto: 'an elven harbor in a forest lagoon at a river mouth: slender white jetties that grow out of giant tree roots and branch like leaves, a waterfall, a crystal beacon on top of a tree tower, hanging bridges, swan-prowed ships with sky blue sails, clear turquoise water. Organic flowing shoreline following the trees, no stone breakwater',
    documento: 'a fine pale parchment with flowing leaf ornaments, a sky blue ribbon and a silver leaf seal, with a feather quill',
    caravana: 'elven traders leading light white carts drawn by white stags',
  },
};

// Cada tipo de lámina: carpeta, proporción, tamaño final en public/ y qué muestra.
// El encuadre copia el de las láminas que ya están en el juego: el invento es solo el artefacto
// sobre el banco, el monopolio es solo el documento, el camino va vacío, etc.
const TIPOS = {
  faccion: { carpeta: 'facciones', archivo: c => c, proporcion: '16:9', tam: '2K', final: [1920, 1080],
    pide: c => `a wide panorama of the capital of ${c.mundo}, with ${c.monumento} as the landmark` },
  caballero: { carpeta: 'cartas', archivo: c => `caballero-${c}`, proporcion: '3:4', tam: '1K', final: [900, 1240],
    pide: c => `one single warrior of ${c.mundo}, standing on foot, full body from head to feet, facing the viewer, weapon in one hand and shield in the other, centered and filling most of the height; behind him a military camp of his people with a banner and two tiny soldiers far away. Not mounted, no animal` },
  monumento: { carpeta: 'cartas', archivo: c => `monumento-${c}`, proporcion: '3:4', tam: '1K', final: [900, 1240],
    pide: c => `${c.monumento}, the great monument of ${c.mundo}, seen whole from a high isometric three-quarter angle, with a small plaza, a statue and a few small buildings around it; only tiny distant figures, no characters in the foreground` },
  carreteras: { carpeta: 'cartas', archivo: c => `carreteras-${c}`, proporcion: '3:4', tam: '1K', final: [900, 1240],
    pide: c => `an empty paved road of large hexagonal stones that starts wide at the bottom of the image and winds away through the countryside of ${c.mundo}, crossing a small bridge; milestones at the roadside; only tiny travellers far in the distance. The road is the subject: no workers, no characters in the foreground` },
  invento: { carpeta: 'cartas', archivo: c => `invento-${c}`, proporcion: '3:4', tam: '1K', final: [900, 1240],
    pide: c => `a still life of an invention: ${c.invento}, standing on a sturdy wooden workbench with an unrolled plan showing its drawing, and a few tools and spare parts around it, in a workshop corner of ${c.mundo}. Only the object: absolutely no people, no hands, no creatures` },
  monopolio: { carpeta: 'cartas', archivo: c => `monopolio-${c}`, proporcion: '3:4', tam: '1K', final: [900, 1240],
    pide: c => `a still life seen from above of a trade charter of ${c.mundo}: ${c.documento}, lying on a wooden table with rolled scrolls beside it and writing tools. The writing is only decorative illegible marks. Close-up of the document: absolutely no people, no hands, no creatures` },
  ruta: { carpeta: 'bonos', archivo: c => `ruta-${c}`, proporcion: '4:3', tam: '1K', final: [1280, 930],
    pide: c => `a trade caravan of ${c.caravana} crossing a stone bridge over a river on a paved road, seen from a high isometric angle, small figures; in the distance a settlement of ${c.mundo}` },
  ejercito: { carpeta: 'bonos', archivo: c => `ejercito-${c}`, proporcion: '4:3', tam: '1K', final: [1280, 930],
    pide: c => `an army of ${c.mundo} standing in tidy ranks on a field, seen from a high isometric angle, many small soldiers with shields and banners, a few riders on ${c.montura} among them, and their fortress on a hill in the background` },
  puerto: { carpeta: 'bonos', archivo: c => `puerto-${c}`, proporcion: '4:3', tam: '1K', final: [1280, 930],
    libre: true, pide: c => `an aerial isometric view of ${c.puerto}. Tiny figures loading cargo. It belongs to ${c.mundo}` },
};
const REFERENCIA = 'roma'; // una lámina del mismo tipo, ya aprobada, marca el estilo

const TODAS = [];
for (const civ of Object.keys(CIVS)) for (const [tipo, t] of Object.entries(TIPOS)) {
  const nombre = `${t.carpeta}/${t.archivo(civ)}`;
  TODAS.push({ nombre, civ, tipo, t, destino: path.join(PUB, t.carpeta, `${t.archivo(civ)}.jpeg`),
    referencia: path.join(PUB, t.carpeta, `${t.archivo(REFERENCIA)}.jpeg`) });
}

const pendienteDe = it => ['.png', '.jpeg', '.webp'].map(x => path.join(PEND, plano(it) + x)).find(f => fs.existsSync(f)) || null;
const estado = it => (fs.existsSync(it.destino) ? 'en el juego' : pendienteDe(it) ? 'pendiente' : 'falta');

function prompt(it) {
  // En las láminas libres (el puerto) la referencia marca el estilo y la altura de cámara, no la forma del lugar.
  const encuadre = it.t.libre
    ? 'The attached reference image is another civilization\'s version of this same card. Keep its camera height and angle, the scale of the '
      + 'figures, the bright clear daylight and the same clean stylized low-poly board game illustration style with flat colors. But the '
      + 'layout of the place must be completely different from the reference: do not reproduce its round harbor wall or its building plan. '
    : 'The attached reference image is another civilization\'s version of this same card. Keep exactly its composition: same camera angle, '
      + 'same framing, same distance and scale of the subject, same amount of empty space, same bright clear daylight, and the same clean '
      + 'stylized low-poly board game illustration style with flat colors. Change only the culture, architecture, people and objects. ';
  return `Create ${it.t.pide(CIVS[it.civ])}. ` + encuadre
    + 'Do not keep any building, monument, arch, column or emblem from the reference. '
    + 'The set must look like one series. Original fantasy design, not based on any existing game, film or brand. '
    + 'Full-bleed illustration that fills the whole canvas: no frame, no border, no rounded corners, no card layout, no readable text, no numbers, no logo, no watermark.';
}

function tipoDeArchivo(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50) return '.png';
  if (buf[0] === 0xff && buf[1] === 0xd8) return '.jpeg';
  if (buf.slice(8, 12).toString() === 'WEBP') return '.webp';
  return '.png';
}

// La imagen viene en base64 dentro de la respuesta; se busca en cualquier nivel.
function buscarImagen(o) {
  if (!o || typeof o !== 'object') return null;
  if (o.type === 'image' && typeof o.data === 'string' && o.data.length > 1000) return o.data;
  let ultima = null;
  for (const v of Array.isArray(o) ? o : Object.values(o)) ultima = buscarImagen(v) || ultima;
  return ultima;
}

async function generar(it) {
  const cuerpo = {
    model: MODELO,
    input: [
      { type: 'text', text: prompt(it) },
      { type: 'image', mime_type: 'image/jpeg', data: fs.readFileSync(it.referencia).toString('base64') },
    ],
    response_format: { type: 'image', mime_type: 'image/png', aspect_ratio: it.t.proporcion, image_size: it.t.tam },
  };
  const r = await fetch(URL_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': ENV.GEMINI_API_KEY, 'Api-Revision': '2026-05-20' },
    body: JSON.stringify(cuerpo),
  });
  const texto = await r.text();
  if (!r.ok) throw new Error(`la API respondió ${r.status}: ${texto.slice(0, 600)}`);
  const datos = buscarImagen(JSON.parse(texto));
  if (!datos) throw new Error(`la respuesta no trae imagen: ${texto.slice(0, 600)}`);
  const buf = Buffer.from(datos, 'base64');
  const viejo = pendienteDe(it);
  if (viejo) fs.rmSync(viejo);
  const salida = path.join(PEND, plano(it) + tipoDeArchivo(buf));
  fs.mkdirSync(path.dirname(salida), { recursive: true });
  fs.writeFileSync(salida, buf);
  return salida;
}

function elegir(args) {
  const civ = args.includes('--civ') ? args[args.indexOf('--civ') + 1] : null;
  if (civ && !CIVS[civ]) throw new Error(`no conozco el imperio "${civ}" (hay: ${Object.keys(CIVS).join(', ')})`);
  const nombres = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--civ').map(n => n.replace(/\\/g, '/').replace(/\.(png|jpe?g|webp)$/i, ''));
  for (const n of nombres) if (!TODAS.some(it => it.nombre === n)) throw new Error(`no conozco "${n}". Mirá los nombres con: lista`);
  if (nombres.length) return TODAS.filter(it => nombres.includes(it.nombre));
  if (civ) return TODAS.filter(it => it.civ === civ);
  if (args.includes('--todas')) return TODAS;
  throw new Error('decime cuáles: nombres, --civ <imperio> o --todas');
}

const costo = lista => lista.reduce((s, it) => s + PRECIO[it.t.tam], 0);

const TITULOS = { faccion: 'Presentación', caballero: 'Caballero', monumento: 'Monumento', carreteras: 'Carreteras', invento: 'Invento',
  monopolio: 'Monopolio', ruta: 'Mayor ruta comercial', ejercito: 'Mayor ejército', puerto: 'Mayor puerto' };
const ARCHIVO_REVISION = path.join(PEND, 'revision.json'); // lo aprobado, rechazado y comentado en la página

// La página de revisión: ampliar, comentar y aprobar o rechazar cada imagen pendiente.
function pagina() {
  const pend = TODAS.filter(it => estado(it) === 'pendiente').map(it => {
    const f = pendienteDe(it);
    return { nombre: it.nombre, titulo: TITULOS[it.tipo], imperio: CIVS[it.civ].nombre,
      archivo: `${path.basename(f)}?v=${Math.round(fs.statSync(f).mtimeMs)}` };
  });
  const plantilla = fs.readFileSync(path.join(RAIZ, 'herramientas', 'revisar-plantilla.html'), 'utf8');
  const html = plantilla.replace('/*DATOS*/[]', () => JSON.stringify(pend));
  fs.mkdirSync(PEND, { recursive: true });
  fs.writeFileSync(path.join(PEND, 'revisar.html'), html);
  return html;
}

// Sirve la página en esta máquina y guarda cada cambio en revision/revision.json.
async function servirRevision(puerto) {
  const http = await import('node:http');
  const tipos = { '.png': 'image/png', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
  const TOPE = 1000000;
  http.createServer((req, res) => {
    const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (ruta === '/' || ruta === '/revisar.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(pagina());
    }
    if (ruta === '/estado' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(fs.existsSync(ARCHIVO_REVISION) ? fs.readFileSync(ARCHIVO_REVISION) : '{}');
    }
    if (ruta === '/estado' && req.method === 'POST') {
      let cuerpo = '';
      req.on('data', d => { cuerpo += d; if (TOPE < cuerpo.length) req.destroy(); });
      req.on('end', () => {
        try { fs.writeFileSync(ARCHIVO_REVISION, JSON.stringify(JSON.parse(cuerpo), null, 1)); res.writeHead(200); res.end('ok'); }
        catch { res.writeHead(400); res.end('mal'); }
      });
      return;
    }
    const nombre = path.basename(ruta); // solo archivos sueltos de la carpeta de revisión
    const archivo = path.join(PEND, nombre);
    if (tipos[path.extname(nombre)] && fs.existsSync(archivo)) {
      res.writeHead(200, { 'Content-Type': tipos[path.extname(nombre)] });
      return fs.createReadStream(archivo).pipe(res);
    }
    res.writeHead(404); res.end('no está');
  }).listen(puerto, '127.0.0.1', () => console.log(`Revisión en http://localhost:${puerto}/  (Ctrl+C para cerrar)`));
}

const [orden, ...args] = process.argv.slice(2);
try {
  if (orden === 'lista') {
    for (const it of TODAS) console.log(`${estado(it).padEnd(12)} ${it.nombre}  (${it.t.proporcion}, ${it.t.tam})`);
    const faltan = TODAS.filter(it => estado(it) === 'falta');
    console.log(`\nFaltan ${faltan.length}, pendientes de aprobar ${TODAS.filter(it => estado(it) === 'pendiente').length}.`);
    console.log(`Modelo ${MODELO}. Generar las que faltan: unos USD ${costo(faltan).toFixed(2)} (precio de lista, sin verificar contra tu factura).`);
    console.log(`Clave: ${ENV.GEMINI_API_KEY ? 'encontrada en .env.local' : 'NO está (falta .env.local con GEMINI_API_KEY=...)'}`);
  } else if (orden === 'generar') {
    if (!ENV.GEMINI_API_KEY) throw new Error('falta la clave: creá .env.local con una línea GEMINI_API_KEY=...');
    const rehacer = args.includes('--rehacer');
    const lista = elegir(args).filter(it => {
      const e = estado(it);
      if (e === 'falta' || (e === 'pendiente' && rehacer)) return true;
      console.log(`salteo ${it.nombre}: ${e}${e === 'pendiente' ? ' (usar --rehacer para hacerla de nuevo)' : ''}`);
      return false;
    });
    console.log(`Genero ${lista.length} con ${MODELO}: unos USD ${costo(lista).toFixed(2)}.`);
    let hechas = 0;
    for (const it of lista) {
      if (!fs.existsSync(it.referencia)) { console.log(`ERROR ${it.nombre}: no está la referencia de estilo`); continue; }
      try { console.log(`ok    ${it.nombre} -> ${path.relative(RAIZ, await generar(it))}`); hechas++; }
      catch (e) { console.log(`ERROR ${it.nombre}: ${e.message}`); if (!hechas) break; } // si falla la primera, no sigo gastando intentos
    }
    pagina();
    console.log(`\nListas ${hechas} de ${lista.length}. Para verlas: revision/revisar.html`);
  } else if (orden === 'incorporar') {
    const ffmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
    if (!ffmpeg) throw new Error('no encuentro ffmpeg, que es el que ajusta el tamaño');
    for (const it of elegir(args)) {
      const de = pendienteDe(it);
      if (!de) { console.log(`salteo ${it.nombre}: no está pendiente`); continue; }
      const [w, h] = it.t.final;
      fs.mkdirSync(path.dirname(it.destino), { recursive: true });
      const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', de, '-vf',
        `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}`, '-q:v', '3', it.destino]);
      if (r.status !== 0) { console.log(`ERROR ${it.nombre}: ${String(r.stderr).trim()}`); continue; }
      const guardar = path.join(PEND, 'incorporadas', plano(it) + path.extname(de));
      fs.mkdirSync(path.dirname(guardar), { recursive: true });
      fs.renameSync(de, guardar);
      console.log(`ok    ${it.nombre} -> public/${it.nombre}.jpeg (${w}x${h})`);
    }
    pagina();
  } else if (orden === 'descartar') {
    for (const it of elegir(args)) {
      const de = pendienteDe(it);
      if (!de) { console.log(`salteo ${it.nombre}: no está pendiente`); continue; }
      const a = path.join(PEND, 'descartadas', `${plano(it)}-${Date.now()}${path.extname(de)}`);
      fs.mkdirSync(path.dirname(a), { recursive: true });
      fs.renameSync(de, a);
      console.log(`ok    ${it.nombre} descartada`);
    }
    pagina();
  } else if (orden === 'revisar') {
    await servirRevision(Number(args[0] || 5198));
  } else if (orden === 'textos') {
    // Los pedidos listos para pegar en la app de Gemini, cuando las imágenes se hacen a mano.
    const forma = { '16:9': 'apaisada 16:9', '3:4': 'vertical 3:4', '4:3': 'apaisada 4:3' };
    let md = '# Textos para generar las ilustraciones en la app de Gemini\n\n'
      + 'Para cada una: adjuntá la imagen de referencia indicada (marca el estilo), pegá el texto y generá.\n'
      + 'Guardá el resultado en esta carpeta (revision) con el nombre que quieras: después se ordenan.\n';
    for (const civ of Object.keys(CIVS)) {
      md += `\n## ${CIVS[civ].nombre}\n`;
      for (const it of TODAS.filter(x => x.civ === civ && estado(x) === 'falta')) {
        md += `\n### ${it.nombre}\n\n- Formato: ${forma[it.t.proporcion]}\n- Referencia a adjuntar: public/${it.t.carpeta}/${it.t.archivo(REFERENCIA)}.jpeg\n\n`
          + '```\n' + prompt(it) + ` Aspect ratio ${it.t.proporcion}.\n` + '```\n';
      }
    }
    fs.mkdirSync(PEND, { recursive: true });
    fs.writeFileSync(path.join(PEND, 'textos.md'), md);
    console.log(`ok -> ${path.join(PEND, 'textos.md')}`);
  } else if (orden === 'prueba') {
    // Una imagen suelta a partir de un texto, para probar la clave. Queda en revision/pruebas.
    if (!ENV.GEMINI_API_KEY) throw new Error('falta la clave en .env.local');
    const r = await fetch(URL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': ENV.GEMINI_API_KEY, 'Api-Revision': '2026-05-20' },
      body: JSON.stringify({ model: MODELO, input: [{ type: 'text', text: args.join(' ') }],
        response_format: { type: 'image', mime_type: 'image/png', aspect_ratio: '1:1', image_size: '1K' } }),
    });
    const texto = await r.text();
    if (!r.ok) throw new Error(`la API respondió ${r.status}: ${texto.slice(0, 800)}`);
    const datos = buscarImagen(JSON.parse(texto));
    if (!datos) throw new Error(`la respuesta no trae imagen: ${texto.slice(0, 800)}`);
    const buf = Buffer.from(datos, 'base64');
    const salida = path.join(PEND, 'pruebas', `prueba-${Date.now()}${tipoDeArchivo(buf)}`);
    fs.mkdirSync(path.dirname(salida), { recursive: true });
    fs.writeFileSync(salida, buf);
    console.log(`ok -> ${salida} (${Math.round(buf.length / 1024)} KB)`);
  } else {
    console.log('Uso: node herramientas/imagenes.mjs lista | generar | incorporar | descartar   (ver el comentario al inicio del archivo)');
  }
} catch (e) {
  console.log(`No se pudo: ${e.message}`);
  process.exitCode = 1;
}
