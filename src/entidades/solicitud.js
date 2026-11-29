/**
 * @typedef {Object} Solicitud
 * @property {string} id
 * @property {string} cliente
 * @property {string} descripcion
 * @property {string} creadaEn - Fecha ISO
 */

/**
 * @typedef {Pick<Solicitud, 'cliente' | 'descripcion'>} DatosSolicitud
 */

export {};
