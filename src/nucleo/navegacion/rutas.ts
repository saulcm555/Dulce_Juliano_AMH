/**
 * Rutas de la app (Expo Router, basadas en archivos de src/app).
 * Los grupos (autenticacion) y (principal) no forman parte de la URL.
 */
export const RUTAS = {
  iniciarSesion: '/iniciar-sesion',
  pedidos: '/pedidos',
  clientes: '/clientes',
  finanzas: '/finanzas',
} as const;

export type RutaApp = (typeof RUTAS)[keyof typeof RUTAS];
