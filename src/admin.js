// Contenido reservado: los imperios de fantasía y el muestrario de Assets se habilitan desde /admin.
// La habilitación vive en sessionStorage: dura mientras la pestaña siga abierta.
// Es un candado de cortesía, no seguridad: todo lo que corre en el navegador se puede leer.
import { CIVS_RESERVADAS } from './juego/consts.js';

const LLAVE = 'imperios-admin';
// Huella de la clave (FNV-1a de 32 bits), para no dejarla escrita tal cual.
const HUELLA = 0x3c33f9e2;
const huella = s => { let h = 0x811c9dc5; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h; };

export const desbloqueado = () => { try { return sessionStorage.getItem(LLAVE) === '1'; } catch { return false; } };
export const civBloqueada = civ => CIVS_RESERVADAS.includes(civ) && !desbloqueado();
export const enAdmin = () => location.pathname.replace(/\/+$/, '') === '/admin';

// /admin: un campo y nada más. Con la clave correcta se habilita y se vuelve al juego.
export function pantallaAdmin() {
  const capa = document.createElement('div');
  capa.id = 'admin';
  capa.innerHTML = '<input type="password" autocomplete="off" spellcheck="false" aria-label="Clave">';
  document.body.appendChild(capa);
  const campo = capa.firstChild;
  campo.focus();
  campo.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter') return;
    if (huella(campo.value) === HUELLA) {
      try { sessionStorage.setItem(LLAVE, '1'); } catch { /* sin almacenamiento no se puede habilitar */ }
      location.replace('/');
    } else {
      campo.value = '';
      campo.classList.remove('mal'); void campo.offsetWidth; campo.classList.add('mal');
    }
  });
}
