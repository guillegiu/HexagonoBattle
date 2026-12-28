// Cómo quiere ver y oír el mapa cada persona. Es de este dispositivo: no cambia nada en la pantalla de los demás.
export const GUSTOS = {
  terreno: { nombre: 'Colores del mapa', nota: 'Con el terreno más suave se distinguen mejor las construcciones.', lista: [['vivo', 'Vivos'], ['poco', 'Un poco suaves'], ['suave', 'Suaves'], ['pastel', 'Pastel']], base: 'poco' },
  marcas: { nombre: 'De quién es cada cosa', nota: 'La casa es un pueblo y la estrella, una ciudad. Borde dorado: tuyo. Celeste: de tus amigos. Claro: de los demás.', lista: [['no', 'Sin marcas'], ['aro', 'Aro'], ['escudo', 'Escudos'], ['todo', 'Aro y escudos']], base: 'todo' },
  nombres: { nombre: 'Nombre bajo el escudo', nota: 'Dice quién es el dueño de cada pueblo y ciudad.', lista: [['si', 'Sí'], ['no', 'No']], base: 'si' },
  sonidos: { nombre: 'Sonido de las animaciones', nota: 'El kraken, la tortuga, el volcán y todo lo que pasa alrededor de la isla.', lista: [['todo', 'Fuerte'], ['bajo', 'Bajo'], ['no', 'Sin sonido']], base: 'bajo' },
  vibra: { nombre: 'Vibración de la pantalla', nota: 'Cuánto tiembla la vista en los momentos fuertes.', lista: [['toda', 'Completa'], ['poca', 'Poca'], ['no', 'Nada']], base: 'toda' },
  fin: { nombre: 'Preguntar al terminar el turno', nota: 'Si te queda algo por hacer, te lo muestra antes de pasar el turno.', lista: [['si', 'Preguntar'], ['no', 'Terminar directo']], base: 'si' },
};
const CLAVE = 'imperios-gustos', vale = (k, v) => !!GUSTOS[k] && GUSTOS[k].lista.some(x => x[0] === v);
export const gustos = Object.fromEntries(Object.entries(GUSTOS).map(([k, g]) => [k, g.base]));
try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(CLAVE)) || {})) if (vale(k, v)) gustos[k] = v; } catch { /* sin almacenamiento */ }

export function elegirGusto(k, v) {
  if (!vale(k, v)) return;
  gustos[k] = v;
  try { localStorage.setItem(CLAVE, JSON.stringify(gustos)); } catch { /* sin almacenamiento */ }
}
// Cuánto se mueve la vista: 1 es completa.
export const vibra = () => ({ toda: 1, poca: 0.35, no: 0 })[gustos.vibra];
// soloMira: quien mira no tiene construcciones propias.
// cuales: solo esas elecciones; sin eso, todas.
export const htmlGustos = (soloMira = false, cuales = null) => `<div class="gustos">${Object.entries(GUSTOS).filter(([k]) => !cuales || cuales.includes(k)).map(([k, g]) => `<div class="gusto${k === 'nombres' && !['escudo', 'todo'].includes(gustos.marcas) ? ' sinuso' : ''}" role="group" aria-label="${g.nombre}"><b>${g.nombre}</b><small>${soloMira && k === 'marcas' ? 'La casa es un pueblo y la estrella, una ciudad. Celeste: de tus amigos. Claro: de los demás.' : g.nota}</small><div>${g.lista.map(([v, n]) => `<button class="${gustos[k] === v ? 'on' : ''}" data-a="gusto" data-v="${k}:${v}" aria-pressed="${gustos[k] === v}">${n}</button>`).join('')}</div></div>`).join('')}</div>`;
