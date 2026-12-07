/**
 * @typedef {Object} Pago
 * @property {string} id
 * @property {string} pedidoId
 * @property {number} monto
 * @property {'efectivo' | 'transferencia' | 'tarjeta'} metodo
 * @property {'anticipo' | 'abono' | 'liquidacion' | null} tipo - liquidacion = pago del saldo restante; null si está anulado
 * @property {string} fechaPago - Fecha ISO
 * @property {string} recibidoPor - id del usuario
 * @property {string} [notas]
 * @property {{ fecha: string, motivo: string, anuladoPor: { id: number, nombre: string } } | null} anulacion - null si está vigente
 */

/**
 * @typedef {Object} IngresoMensual
 * @property {string} mes - Formato "YYYY-MM"
 * @property {number} ingresoTotal
 * @property {number} saldoPendiente
 * @property {number} cantidadPedidos
 */

export {};
