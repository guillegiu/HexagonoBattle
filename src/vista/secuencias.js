// Lo que pasa en cada mapa, en cuatro fases. Lo de cada fase queda a la vista para la siguiente, y la última deja el mapa cambiado.

import { mesa, lava, hielo, tortuga, nubes } from './secuencias-a.js';
import { espacio } from './agujero.js';
import { abismo, dunas, flor, pantano, neon } from './secuencias-b.js';

export const FASES = {
  espacio: [['El remolino se acelera', 9], ['Nace el agujero negro', 11], ['Basura espacial', 10], ['Se traga todo', 15]],
  mesa: [['El gato mira', 6], ['Tira un dado', 6], ['Maúlla', 7], ['Tira el café', 13]],
  lava: [['Tiembla el fondo', 7], ['Crece el volcán', 9], ['Humo y relámpagos', 8], ['La erupción', 15]],
  hielo: [['Cruje el hielo', 7], ['Una sombra abajo', 9], ['Asoma la aleta', 10], ['Salta la ballena', 13]],
  tortuga: [['Las suyas despiertan y se van', 16.5], ['Despierta sola', 10], ['Las busca', 11], ['Vuelve a su hogar', 16]],
  nubes: [['Se nubla', 7], ['Caen rayos', 8], ['Un rugido lejano', 9], ['El dragón de tormenta', 16]],
  abismo: [['Se apagan las luces', 6], ['Un llamado del fondo', 9], ['Una luz en lo oscuro', 10], ['El tentáculo', 16]],
  dunas: [['Algo suena a lo lejos', 7], ['Algo bajo la arena', 9], ['Tormenta de arena', 9], ['El gusano gigante', 14]],
  flor: [['Llegan las abejas', 8], ['El panal', 9], ['La reina', 10], ['Florece todo', 14]],
  pantano: [['Burbujas', 7], ['Un gruñido del fondo', 8], ['Se levanta el hongo gigante', 10], ['Lluvia de esporas', 14]],
  neon: [['Fallas', 7], ['Se corta la luz', 6], ['El virus', 10], ['Reinicio', 12]],
};
export const TITULOS = { espacio: 'El agujero negro', mesa: 'El gato', lava: 'El gran volcán', hielo: 'La ballena', tortuga: 'La tortuga vuelve a su hogar', nubes: 'El dragón de tormenta', abismo: 'El pez y el tentáculo', dunas: 'El gusano gigante', flor: 'La abeja reina', pantano: 'El hongo gigante', neon: 'El virus' };
export const HISTORIAS = { espacio, mesa, lava, hielo, tortuga, nubes, abismo, dunas, flor, pantano, neon };
// Lugar que cada secuencia necesita libre: x, z y radio. Lo demás del mapa se acomoda alrededor.
export const LUGAR = { espacio: [0, -16, 8.5], lava: [0, -19.5, 12.4], hielo: [0, -13, 6.6], abismo: [0, -18.4, 7.5], dunas: [0, -14.5, 6.6], pantano: [0, -12.8, 6.4], nubes: null };
