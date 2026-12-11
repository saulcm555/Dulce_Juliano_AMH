/**
 * Cliente tal como lo devuelve la API (`GET /clientes`, `GET /clientes/{id}`).
 * @typedef {Object} Cliente
 * @property {number} id
 * @property {string} nombreCompleto
 * @property {string} telefono - De 7 a 15 dígitos; único por cliente.
 * @property {string | null} [ubicacion] - Falta en listas guardadas sin conexión antes de que existiera.
 * @property {string | null} notas - Descripción de la persona.
 * @property {number} pedidosActivos - Pedidos que no están entregados ni cancelados.
 * @property {string | null} ultimaEntrega - Fecha ISO UTC de su último pedido.
 * @property {string} creadoEn - Fecha ISO UTC
 * @property {string} actualizadoEn - Fecha ISO UTC
 */

/**
 * Datos que se envían para crear (`POST`) o editar (`PATCH`) un cliente.
 * @typedef {Object} DatosCliente
 * @property {string} nombreCompleto
 * @property {string} telefono
 * @property {string} [ubicacion]
 * @property {string} [notas] - Descripción de la persona.
 */

/**
 * Forma común de todas las listas paginadas de la API.
 * @template T
 * @typedef {Object} ListaPaginada
 * @property {T[]} datos
 * @property {{ pagina: number, limite: number, total: number }} paginacion
 */

export {};
