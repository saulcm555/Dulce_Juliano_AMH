/**
 * @typedef {Object} EspecificacionesPedido
 * @property {string} tipoProducto
 * @property {string} sabor
 * @property {string} [relleno]
 * @property {number} porciones
 * @property {string} diseno
 * @property {string} [imagenReferenciaUrl]
 */

/**
 * @typedef {Object} Pedido
 * @property {string} id
 * @property {string} codigo
 * @property {string} clienteId
 * @property {EspecificacionesPedido} especificaciones
 * @property {string} fechaEntrega - Fecha ISO
 * @property {'pendiente' | 'en_proceso' | 'listo' | 'entregado' | 'cancelado'} estado
 * @property {number} costoTotal
 * @property {number} montoPagado
 * @property {number} saldoPendiente
 * @property {'pendiente' | 'parcial' | 'pagado'} estadoPago
 * @property {string} [asignadoA] - id del usuario
 * @property {string} [notas]
 * @property {string} creadoEn - Fecha ISO
 * @property {string} actualizadoEn - Fecha ISO
 * @property {string} creadoPor - id del usuario
 */

export {};
