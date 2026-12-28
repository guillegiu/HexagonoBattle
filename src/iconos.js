// Íconos de línea del menú y de la ventana de la cuenta. Uno por sección, todos con el mismo trazo.
const D = {
  perfil: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>',
  historial: '<path d="M4 5v5h5"/><path d="M4.600 14.500A8 8 0 1 0 5.500 7L4 10"/><path d="M12 8v4.500l3 2"/>',
  logros: '<path d="M8.500 13.500L6 21l3.500-1.500L12 21.500l2.500-2L18 21l-2.500-7.500"/><path d="M12 2.500l5.500 3.200v6.100L12 15l-5.500-3.200V5.700z"/>',
  coleccion: '<path d="M8.500 3.500l4 2.300v4.600l-4 2.300-4-2.300V5.800zM15.500 11.300l4 2.300v4.600l-4 2.300-4-2.300v-4.600z"/>',
  tienda: '<path d="M4.500 12v8.500h15V12M3 8.500L5.500 4h13L21 8.500a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20.500V15h4v5.500"/>',
  cofres: '<path d="M4 11v9h16v-9M4 11c0-4 2.500-6.500 8-6.500s8 2.500 8 6.500zM4 11h16M10 11v4h4v-4"/>',
  gente: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19.500c.6-3.500 3-5.200 6.500-5.200s5.900 1.700 6.500 5.200M15.500 5.300a3.500 3.500 0 0 1 0 6.400M18 14.800c2 .8 3.200 2.400 3.500 4.700"/>',
  avisos: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 21h4M12 5V3"/>',
  sumar: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19.500c.6-3.500 3-5.200 6.500-5.200s5.900 1.700 6.500 5.200M19 7v6M16 10h6"/>',
  enlace: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700L12 17"/>',
  compartir: '<circle cx="6" cy="12" r="2.500"/><circle cx="17.500" cy="5.500" r="2.500"/><circle cx="17.500" cy="18.500" r="2.500"/><path d="M8.200 10.800l7.100-4M8.200 13.200l7.100 4"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
  accesos: '<circle cx="8" cy="15.500" r="4"/><path d="M11 12.500L20 3.500M16.500 7l3 3M14 9.500l2 2"/>',
  salir: '<path d="M14 4.500H5v15h9M10 12h10.500M17 8.500l3.500 3.500-3.500 3.500"/>',
  tutorial: '<path d="M12 6.500C9.800 5 7 4.500 3.500 4.700v13.600c3.500-.2 6.300.3 8.500 1.800 2.200-1.500 5-2 8.500-1.800V4.700C17 4.500 14.200 5 12 6.500zM12 6.500v13.600"/>',
  assets: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>',
};
export const icono = k => `<svg class="trazo" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${D[k]}</svg>`;
