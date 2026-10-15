/**
 * @typedef {Object} Pago
 * @property {string} id
 * @property {string} pedidoId
 * @property {number} monto
 * @property {'efectivo' | 'transferencia' | 'tarjeta'} metodo
 * @property {'anticipo' | 'abono' | 'liquidacion'} tipo - liquidacion = pago del saldo restante
 * @property {string} fechaPago - Fecha ISO
 * @property {string} recibidoPor - id del usuario
 * @property {string} [notas]
 */

/**
 * @typedef {Object} IngresoMensual
 * @property {string} mes - Formato "YYYY-MM"
 * @property {number} ingresoTotal
 * @property {number} saldoPendiente
 * @property {number} cantidadPedidos
 */

export {};
