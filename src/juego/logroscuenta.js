// Logros de la cuenta: lo que una persona va juntando partida tras partida. No son los tres logros de partida (ruta, ejército y puerto).
// Los que dicen "ya" los calcula el servidor (servidor/logros.mjs) y se ven en el perfil. Con "no" quedan escritos sin que nadie los pueda ganar.
// Cada renglón: dificultad | de dónde sale | clave | nombre | qué hay que hacer.
//   dificultad: 1 fácil, 2 medio, 3 difícil. Las de partida se midieron con 400 partidas simuladas entre bots.
//   de dónde sale: ya = el servidor guarda lo que hace falta; no = hay que empezar a contarlo.
// Ninguno da ventaja al jugar, y todos se pueden cumplir con las reglas y los topes de siempre (15 caminos, 5 pueblos, 4 ciudades).
import { CIVS, CIVS_RESERVADAS, TERRENOS } from './consts.js';
import { OBJETOS } from './catalogo.js';

const cuantos = grupo => Object.values(OBJETOS).filter(o => o.grupo === grupo).length;
const TODOS = Object.keys(OBJETOS).length, IMPERIOS = Object.keys(CIVS).length, BASICOS = IMPERIOS - CIVS_RESERVADAS.length;

// Lo que cada partida anota de cada jugador (juego/hechos.js), con lo máximo que el servidor acepta de cada cosa. van: esa partida lo fue anotando desde el principio.
export const HECHOS = { van: 1, mano: 95, pan: 1, ruta: 15, cercos: 4, materiales: 5, numeros: 10, juntos: 3, pueblos: 5, puertos: 8, oro: 1, arena: 1, ultimo: 1, dobles: 300, dos: 1, doce: 1, repite: 1, sietes: 1, cosecha: 40, cobradoce: 100, justo: 1,
  paloma: 1, bloqueo: 1, pobre: 1, robos: 100, robado: 100, tratos: 300, negocio: 1, todos: 1, contras: 100, rechazos: 300, dosporuno: 300, gestos: 999, tesoros: 25, reliquia: 1, monopolio: 95, nada: 1, atajo: 1, arrebato: 1, descarte: 50, apuro: 1, raros: 1, estilo: 1, combinado: 1 };
// Los que se consiguen con lo anotado en una sola partida, ganes o pierdas: [logro, qué se mira, desde cuánto]. Se avisan en el momento y el servidor los da al terminar.
export const EN_PARTIDA = [['tesorito', 'tesoros'], ['trato', 'tratos'], ['cerco', 'cercos'], ['ocho', 'cercos', 2], ['ruta8', 'ruta', 8], ['ruta10', 'ruta', 10], ['surtido', 'materiales', 5], ['barrio', 'juntos', 3], ['oro', 'oro'], ['abanico', 'numeros', 8], ['cinco', 'pueblos', 5], ['arena', 'arena'],
  ['regateo', 'contras'], ['negocio', 'negocio'], ['muelle', 'puertos'], ['puertos3', 'puertos', 3], ['remate', 'dosporuno', 5], ['amigable', 'todos'], ['granero', 'mano', 15], ['avaro', 'mano', 20], ['saqueo', 'robos'], ['monopolio', 'monopolio', 8], ['carreteras', 'atajo'], ['arrebato', 'arrebato'], ['bloqueo', 'bloqueo'],
  ['doble', 'dobles'], ['repite', 'repite'], ['siete3', 'sietes'], ['cosecha6', 'cosecha', 6], ['cosecha8', 'cosecha', 8], ['doce', 'cobradoce', 2], ['justo', 'justo'],
  ['nada', 'nada'], ['desastre', 'descarte', 8], ['pobre', 'pobre'], ['paloma', 'paloma'], ['nadie', 'rechazos', 5], ['pensador', 'apuro'], ['pan', 'pan']];
// Lo que solo sabe el servidor de salas: si creó la sala, si volvió después de un corte y si alguien la estaba mirando.
export const HECHOS_SALA = ['creo', 'volvio', 'publico'];

// Cuántas cuentas entran en Primer Desembarco. Cuando se completan, nadie más lo puede conseguir.
export const PIONEROS = 30;
const TIPOS = [
  ['unicos', 'Únicos', 'Solo le figuran a quien los tiene. A los demás no les aparecen como pendientes.', `
3|ya|masalla|Más allá del hexágono|
3|ya|desembarco|Primer Desembarco|Creá una de las primeras ${PIONEROS} cuentas de Hextorium.`],
  ['inicio', 'Primeros pasos', 'Para que las primeras partidas ya dejen algo.', `
1|ya|estreno|Pie en la isla|Terminá tu primera partida, ganes o pierdas.
1|ya|primera|Primera corona|Ganá tu primera partida.
1|ya|fundador|Piedra fundamental|Convertí un pueblo en ciudad por primera vez.
1|ya|mesa|Mesa compartida|Terminá una partida en la que juegue al menos otra persona, no solo bots.
1|ya|tesorito|¿Qué habrá adentro?|Comprá tu primer tesoro durante una partida.
1|ya|trato|Trato hecho|Cerrá tu primer intercambio de materiales con otro jugador.
1|ya|mudanza|Mi lugar en el mundo|Personalizá Tu isla por primera vez: cambiá un hexágono, una ficha o lo que quieras.
1|ya|alumno|Con las reglas claras|Completá el tutorial de principio a fin.`],
  ['victorias', 'Victorias', 'Los que se suman con el tiempo.', `
1|ya|gana5|Cinco coronas|Ganá 5 partidas.
2|ya|gana25|Veinticinco coronas|Ganá 25 partidas.
3|ya|gana100|Leyenda de la isla|Ganá 100 partidas.
2|ya|racha3|Racha encendida|Ganá 3 partidas seguidas, sin perder ninguna en el medio.
3|ya|racha5|Nadie me baja|Ganá 5 partidas seguidas en salas con otras personas.
2|ya|completa4|Mesa brava|Ganá una partida de 4 personas, sin ningún bot en la mesa.
2|ya|corta|Sprint|Ganá una partida configurada a 8 puntos.
2|ya|larga|Maratón|Ganá una partida configurada a 12 puntos.
1|ya|juega10|Habitué|Terminá 10 partidas, ganes o pierdas.
2|ya|juega50|Vecino ilustre|Terminá 50 partidas, ganes o pierdas.
3|ya|juega200|Parte del paisaje|Terminá 200 partidas, ganes o pierdas.`],
  ['formas', 'Formas de ganar', 'No alcanza con ganar: importa cómo.', `
3|ya|sinciudad|Alcalde de pueblo|Ganá una partida sin haber construido ninguna ciudad, solo con pueblos.
2|ya|cuatro|Cuatro capitales|Ganá una partida con tus 4 ciudades construidas.
2|ya|sinlogros|Sin medallas|Ganá sin tener ninguna de las tres medallas: Mayor Ruta Comercial, Mayor Ejército y Mayor Puerto.
2|ya|dobles|Doble medalla|Ganá con dos medallas a la vez, entre Mayor Ruta Comercial, Mayor Ejército y Mayor Puerto.
3|ya|triples|Lo quiero todo|Ganá una partida teniendo a la vez la Mayor Ruta Comercial, el Mayor Ejército y el Mayor Puerto.
2|ya|rutero|El camino a la corona|Ganá una partida teniendo la Mayor Ruta Comercial.
2|ya|general|A paso de marcha|Ganá una partida teniendo el Mayor Ejército.
2|ya|almirante|Viento en popa|Ganá una partida teniendo el Mayor Puerto.
2|ya|sintesoro|Sin sorpresas|Ganá una partida sin comprar ningún tesoro.
2|ya|sinpuerto|De espaldas al mar|Ganá una partida sin construir en ningún puerto.
2|ya|sintrato|Me arreglo solo|Ganá una partida sin intercambiar materiales con otros jugadores. Con el banco sí se puede.
2|ya|aplasta|Sin discusión|Ganá sacándole 5 puntos o más al que salió segundo.
2|ya|pelo|Por un pelo|Ganá una partida en la que a otro jugador le faltaba un solo punto para ganar.
3|ya|remonta|De atrás se ve todo|Ganá una partida en la que ibas último cuando el primer jugador llegó a 7 puntos.
3|ya|reliquia|As bajo la manga|Ganá con el punto de una Reliquia que te salió en un tesoro comprado en ese mismo turno.
3|ya|rapida|Relámpago|Ganá una partida a 10 puntos en 12 rondas o menos.`],
  ['imperios', 'Imperios', 'Para probarlos a todos. Ninguno juega distinto.', `
1|ya|turista|Turista|Terminá partidas jugando con 3 imperios distintos.
2|ya|basicos|Los ${BASICOS} de siempre|Terminá al menos una partida con cada uno de los ${BASICOS} imperios básicos.
3|ya|coronas|${BASICOS} coronas|Ganá al menos una partida con cada uno de los ${BASICOS} imperios básicos.
2|ya|fiel|Hasta la muerte|Terminá 20 partidas con el mismo imperio.
3|ya|dinastia|Dinastía|Ganá 10 partidas con el mismo imperio.
2|ya|fantasia|Más allá del mapa|Terminá una partida con Brugash, Nekraal o Thalendir, los imperios de fantasía.
3|ya|orbe|Historia universal|Ganá al menos una partida con cada uno de los ${IMPERIOS} imperios, incluidos los de fantasía.
2|ya|espejo|Primos lejanos|Ganá una partida en la que otro jugador use tu mismo imperio.`],
  ['obras', 'Caminos y ciudades', 'Todo lo que se arma sobre el tablero.', `
3|ya|cerco|Cerco perfecto|Rodeá un hexágono entero con 6 caminos tuyos, uno en cada lado.
3|ya|ocho|Doble vuelta|Rodeá dos hexágonos enteros con caminos tuyos en la misma partida.
3|ya|quince|Ni una carretera más|Colocá los 15 caminos que tenés disponibles en una misma partida.
2|ya|ruta8|Ruta de la seda|Armá una ruta de 8 caminos tuyos seguidos, sin cortes.
3|ya|ruta10|De costa a costa|Armá una ruta de 10 caminos tuyos seguidos, sin cortes.
1|ya|surtido|De todo un poco|Tené pueblos o ciudades que cobren los 5 materiales: madera, arcilla, trigo, carne y mineral.
2|ya|barrio|Barrio cerrado|Tené 3 pueblos o ciudades tuyos alrededor del mismo hexágono.
2|ya|oro|Esquina de oro|Construí un pueblo en una esquina que toque un hexágono con 6 y otro con 8, los números que más salen.
2|ya|abanico|Ocho números|Tené pueblos o ciudades que cobren con 8 números distintos de los dados.
2|ya|cinco|Pueblo chico|Tené 5 pueblos en el mapa al mismo tiempo, sin contar las ciudades.
1|ya|arena|Casa en la arena|Construí un pueblo en una esquina que toque el desierto.
3|ya|obrero|Mil caminos|Colocá 1.000 caminos, sumando todas tus partidas.
2|ya|urbanista|Cincuenta ciudades|Llegá a 50 ciudades construidas, sumando todas tus partidas.`],
  ['comercio', 'Comercio y puertos', 'Para quienes charlan, ofrecen y regatean.', `
2|ya|mercader|Mercader|Cerrá 25 intercambios con otros jugadores, sumando todas tus partidas.
3|ya|magnate|La feria soy yo|Cerrá 150 intercambios con otros jugadores, sumando todas tus partidas.
2|ya|regateo|Te doy la mitad|Hacé una contraoferta y que el otro jugador la acepte.
2|ya|negocio|Negocio redondo|Entregá 1 solo material y recibí 3 o más en un intercambio con otro jugador.
1|ya|muelle|Primer muelle|Construí tu primer pueblo en una esquina con puerto.
3|ya|puertos3|Dueño de la costa|Tené pueblos o ciudades en 3 puertos distintos en la misma partida.
2|ya|remate|Dos por uno|Cambiá con el banco 5 veces en una partida usando un puerto de 2 a 1.
2|ya|amigable|Buena gente|Intercambiá materiales con cada uno de los otros jugadores en la misma partida.
2|ya|granero|Granero lleno|Juntá 15 materiales en la mano al mismo tiempo.
3|ya|avaro|No me entra más|Juntá 20 materiales en la mano al mismo tiempo.`],
  ['caballeros', 'Amenaza y tesoros', 'Saqueos, caballeros y cartas bien jugadas.', `
1|ya|saqueo|Mano larga|Robale un material a otro jugador por primera vez, al mover la amenaza.
2|ya|cien|Terror de la comarca|Robá 100 materiales al mover la amenaza, sumando todas tus partidas.
3|ya|cinco5|Caballería pesada|Usá 5 tesoros de Caballero en una misma partida.
2|ya|monopolio|Todo para mí|Usá un tesoro de Monopolio y quedate con 8 materiales o más de los rivales.
2|ya|carreteras|Atajo|Conseguí la Mayor Ruta Comercial con los 2 caminos gratis de un tesoro de Carreteras.
2|ya|museo|Museo propio|Terminá una partida con 2 Reliquias, los tesoros que valen 1 punto.
3|ya|museo3|Colección privada|Terminá una partida con 3 Reliquias, los tesoros que valen 1 punto.
2|ya|arrebato|Eso era mío|Quitale a otro jugador la Mayor Ruta Comercial, el Mayor Ejército o el Mayor Puerto.
2|ya|intocable|Intocable|Terminá una partida sin que nadie te robe ni un material con la amenaza.
2|ya|bloqueo|Justo ahí no|Poné la amenaza en un hexágono con 6 u 8 donde tengan construcciones al menos dos rivales.`],
  ['azar', 'Dados y suerte', 'No se buscan: pasan. Por eso alegran.', `
1|ya|doble|Dobles|Tirá los dados y sacá el mismo número en los dos.
2|ya|docedos|De punta a punta|Sacá un 2 y un 12 en la misma partida, en tiradas tuyas.
2|ya|repite|Dados con memoria|Sacá el mismo total de dados en 3 turnos tuyos seguidos.
3|ya|siete3|El siete te persigue|Sacá un 7 en 3 turnos tuyos seguidos.
2|ya|cosecha6|Buena cosecha|Cobrá 6 materiales o más con una sola tirada de dados.
3|ya|cosecha8|Lluvia de materiales|Cobrá 8 materiales o más con una sola tirada de dados.
2|ya|doce|El 12 también existe|Cobrá materiales con un 12 dos veces en la misma partida.
1|ya|justo|Siete justos|Que salga un 7 cuando tenés exactamente 7 materiales, el máximo que se salva de descartar.
3|ya|raros|Dados embrujados|Terminá una partida en la que el conteo de números diga "Es una racha poco común".`],
  ['coleccion', 'Colección', 'Los números salen del catálogo: si se agregan objetos, se actualizan solos.', `
1|ya|cofre1|Se abrió|Abrí tu primer cofre de la cuenta.
2|ya|cofre25|Manos de cerrajero|Abrí 25 cofres de la cuenta.
1|ya|objetos10|Coleccionista|Conseguí 10 objetos distintos para tu colección.
2|ya|objetos50|Vitrina llena|Conseguí 50 objetos distintos para tu colección.
3|ya|objetostodos|No falta nada|Conseguí los ${TODOS} objetos del catálogo.
2|ya|legendario|Brilla en la oscuridad|Conseguí tu primer objeto de rareza legendaria.
2|ya|campos|Dueño del trigal|Conseguí los ${cuantos('campos')} diseños de hexágono de ${TERRENOS.campos.nombre}.
2|ya|bosque|Guardabosques|Conseguí los ${cuantos('bosque')} diseños de hexágono de ${TERRENOS.bosque.nombre}.
2|ya|pradera|Pastor de todo|Conseguí los ${cuantos('pradera')} diseños de hexágono de ${TERRENOS.pradera.nombre}.
2|ya|barranca|Manos de barro|Conseguí los ${cuantos('barrial')} diseños de hexágono de ${TERRENOS.barrial.nombre}.
3|ya|montana|Rey de la montaña|Conseguí los ${cuantos('montana')} diseños de hexágono de ${TERRENOS.montana.nombre}.
3|ya|desierto|Arenas perdidas|Conseguí los ${cuantos('desierto')} diseños de hexágono de ${TERRENOS.desierto.nombre}.
2|ya|dados20|Mano de dados|Conseguí 20 dados distintos para tu colección.
2|ya|retratos20|Galería de caras|Conseguí 20 retratos distintos para tu perfil.
2|ya|caritas20|Cara de todo|Conseguí 20 reacciones distintas para mandar en las partidas.
3|ya|amenazas|Domador de amenazas|Conseguí las ${cuantos('bandidos')} amenazas que se pueden usar en lugar de la común.
3|ya|puertos5|Capitanía de puertos|Conseguí los ${cuantos('puerto')} puertos con diseño de imperio.
2|ya|creado|Hecho a mano|Creá tu primer objeto con polvo de hextorium.
3|ya|epico5|Gusto caro|Creá con polvo 5 objetos de rareza épica o legendaria.`],
  ['mundo', 'Mapas e isla', 'Para quienes miran el paisaje.', `
2|ya|historia|Hasta el final del cuento|Quedate en una partida hasta ver las 4 etapas de la historia de su mapa.
3|ya|historias|Cuentacuentos|Mirá las 4 etapas de la historia en 6 mapas distintos.
3|ya|mapas|Atlas|Conseguí los ${cuantos('mar')} mapas especiales del catálogo.
2|ya|tortuga|Volvió a casa|Jugá en el mapa de la tortuga gigante hasta la última etapa, cuando se reencuentra con las suyas.
2|ya|estilo|Isla de autor|Terminá una partida con un diseño propio en cada uno de los 6 tipos de hexágono.
2|ya|combinado|De pies a cabeza|Terminá una partida usando el dado, un puerto y al menos 3 reacciones del mismo imperio con el que jugás.`],
  ['gente', 'Amigos', 'Los que hacen que vuelva la mesa.', `
1|ya|amigo1|Uno más en la mesa|Sumá a tu primer amigo a la lista.
2|ya|amigo10|Popular|Llegá a 10 amigos en tu lista.
2|ya|revancha|Clásico de siempre|Terminá 10 partidas con la misma persona en la mesa.
1|ya|visita|Visita de cortesía|Viajá a la isla de un amigo desde su perfil.
1|ya|anfitrion|La casa invita|Creá una sala y jugá la partida hasta el final.
2|ya|invita1|Boca a boca|Invitá a alguien con tu link y que termine su primera partida.
3|ya|invita10|Embajada|Invitá con tu link a 10 personas y que cada una termine su primera partida.
1|ya|tribuna|Desde la tribuna|Entrá a mirar la partida de un amigo y quedate hasta el final.
2|ya|publico|Con público|Ganá una partida mientras alguien la está mirando.
1|ya|caritas|Dicho con una cara|Mandá al menos una reacción en 10 partidas distintas.
2|ya|palabra|De palabra|Terminá 20 partidas seguidas con otras personas, sin abandonar ninguna.`],
  ['secretos', 'Secretos', 'Se ven con un signo de pregunta hasta conseguirlos.', `
2|ya|nada|Monopolio de nada|Usá un tesoro de Monopolio y que ningún rival tenga el material que pediste.
2|ya|casi|Tan cerca|Perdé una partida cuando te faltaba un solo punto para ganar.
3|ya|desastre|Se me cayó todo|Descartá 8 materiales o más de una vez, por un 7 en los dados.
2|ya|pobre|A mano limpia|Que otro jugador ponga la amenaza en un hexágono tuyo cuando no tenés ni un material.
2|ya|paloma|Paloma de la paz|Mové la amenaza a un hexágono donde ningún rival tenga construcciones.
2|ya|nadie|Nadie me quiere|Que te rechacen 5 ofertas de intercambio en la misma partida.
2|ya|pensador|Contra el reloj|Terminá tu turno cuando quedan menos de 3 segundos en el reloj.
3|ya|regreso|No me fui, me caí|Perdé la conexión en plena partida, volvé a entrar y ganala.
2|ya|pan|No solo de pan|Tené 7 o más de trigo en la mano y ningún otro material.
2|ya|madrugada|Una más y me duermo|Terminá una partida entre las 3 y las 5 de la mañana, hora argentina.`],
];

export const DIFICULTAD = { 1: 'Fácil', 2: 'Medio', 3: 'Difícil' };
// [{ id, nombre, nota, logros: [{ id, nombre, texto, dif, ya, secreto, unico }] }]
// Más allá del hexágono es solo de los administradores y no lleva texto: se muestra el emblema y el nombre, nada más.
export const nivelDe = l => (l.unico ? 'Único' : DIFICULTAD[l.dif]);
export const LOGROS_CUENTA = TIPOS.map(([id, nombre, nota, texto]) => ({ id, nombre, nota, logros: texto.trim().split('\n').map(l => { const [d, de, clave, n, que] = l.split('|'); return { id: clave, nombre: n, texto: que, dif: Number(d), ya: de === 'ya', secreto: id === 'secretos', unico: id === 'unicos' }; }) }));
const POR = Object.fromEntries(LOGROS_CUENTA.flatMap(g => g.logros).map(l => [l.id, l]));
export const logroDe = id => POR[id];
