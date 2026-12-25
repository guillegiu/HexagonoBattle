// Íconos de línea del menú y de la ventana de la cuenta. Uno por sección, todos con el mismo trazo.
const D = {
  perfil: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>',
  historial: '<path d="M4 5v5h5"/><path d="M4.600 14.500A8 8 0 1 0 5.500 7L4 10"/><path d="M12 8v4.500l3 2"/>',
  coleccion: '<path d="M8.500 3.500l4 2.300v4.600l-4 2.300-4-2.300V5.800zM15.500 11.300l4 2.300v4.600l-4 2.300-4-2.300v-4.600z"/>',
  tienda: '<path d="M4 11v9h16v-9M4 11c0-4 2.500-6.500 8-6.500s8 2.500 8 6.500zM4 11h16M10 11v4h4v-4"/>',
  gente: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19.500c.6-3.500 3-5.200 6.500-5.200s5.900 1.700 6.500 5.200M15.500 5.300a3.500 3.500 0 0 1 0 6.400M18 14.800c2 .8 3.200 2.400 3.500 4.700"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
  accesos: '<circle cx="8" cy="15.500" r="4"/><path d="M11 12.500L20 3.500M16.500 7l3 3M14 9.500l2 2"/>',
  salir: '<path d="M14 4.500H5v15h9M10 12h10.500M17 8.500l3.500 3.500-3.500 3.500"/>',
  tutorial: '<path d="M12 6.500C9.800 5 7 4.500 3.500 4.700v13.600c3.500-.2 6.300.3 8.500 1.800 2.200-1.500 5-2 8.500-1.800V4.700C17 4.500 14.200 5 12 6.500zM12 6.500v13.600"/>',
  assets: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>',
};
export const icono = k => `<svg class="trazo" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${D[k]}</svg>`;
