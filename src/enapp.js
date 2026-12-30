// Si el juego se abrió desde la app de Android. Google Play no permite cobrar ahí con otro medio de pago, así que la tienda muestra las compras apagadas.
// La app entra por /?app=android; si abre un enlace (una sala, un amigo), se la reconoce por quién la abrió.
// Se guarda solo en esta pestaña: la app comparte el almacenamiento con Chrome, y en la web se sigue vendiendo.
const LLAVE = 'hextorium-app';
function mirar() {
  try {
    if (new URLSearchParams(location.search).get('app') === 'android' || /^android-app:\/\/com\.hextorium\./.test(document.referrer)) sessionStorage.setItem(LLAVE, '1');
    return sessionStorage.getItem(LLAVE) === '1';
  } catch { return new URLSearchParams(location.search).get('app') === 'android'; }
}
export const EN_APP = mirar();
