// Lo que pasa en cada mapa, en cuatro fases. Lo de cada fase queda a la vista para la siguiente, y la última deja el mapa cambiado.

import { mesa, lava, hielo, tortuga, nubes } from './secuencias-a.js';
import { abismo, dunas, flor, pantano, neon } from './secuencias-b.js';

export const FASES = {
  mesa: [['El gato mira', 6], ['Tira un dado', 6], ['Maúlla', 7], ['Tira el café', 13]],
  lava: [['Tiembla el fondo', 7], ['Crece el volcán', 9], ['Humo y relámpagos', 8], ['La erupción', 15]],
  hielo: [['Cruje el hielo', 7], ['Una sombra abajo', 9], ['Asoma la aleta', 10], ['Salta la ballena', 13]],
  tortuga: [['Se despierta', 7], ['Su grito', 7], ['Echa a volar', 9], ['Otro sueño', 12]],
  nubes: [['Se nubla', 7], ['Caen rayos', 8], ['Un rugido lejano', 9], ['El dragón de tormenta', 16]],
  abismo: [['Se apagan las luces', 6], ['Dos ojos', 8], ['El pez gigante', 11], ['La ciudad hundida', 13]],
  dunas: [['Se levanta viento', 7], ['Tormenta de arena', 9], ['Pasa el gusano', 11], ['La esfinge', 14]],
  flor: [['Llegan las abejas', 8], ['El panal', 9], ['La reina', 10], ['Florece todo', 14]],
  pantano: [['Burbujas', 7], ['Manos en el barro', 8], ['Niebla verde', 8], ['El monstruo de barro', 13]],
  neon: [['Fallas', 7], ['Se corta la luz', 6], ['El virus', 10], ['Reinicio', 12]],
};
export const TITULOS = { mesa: 'El gato', lava: 'El gran volcán', hielo: 'La ballena', tortuga: 'El despertar de la tortuga', nubes: 'El dragón de tormenta', abismo: 'La ciudad hundida', dunas: 'La esfinge enterrada', flor: 'La abeja reina', pantano: 'El monstruo de barro', neon: 'El virus' };
export const HISTORIAS = { mesa, lava, hielo, tortuga, nubes, abismo, dunas, flor, pantano, neon };
// Lugar que cada secuencia necesita libre: x, z y radio. Lo demás del mapa se acomoda alrededor.
export const LUGAR = { lava: [0, -15, 7.5], hielo: [0, -13, 6.6], abismo: [0, -14.5, 6.5], dunas: [0, -14, 5.5], pantano: [0, -12.5, 4.6], nubes: null };
