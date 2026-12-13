/** @typedef {'efectivo' | 'transferencia' | 'tarjeta'} MetodoPago */

/**
 * Pago de un pedido. Nunca se borra ni se edita: un pago mal registrado se anula con un motivo
 * y deja de sumar al pedido y a Finanzas.
 * @typedef {Object} Pago
 * @property {number} id
 * @property {number} pedidoId
 * @property {number} monto - Dólares con hasta 2 decimales.
 * @property {MetodoPago} metodo
 * @property {'anticipo' | 'abono' | 'liquidacion' | null} tipo - Lo deduce la API; null si está anulado.
 * @property {string} fechaPago - Fecha ISO UTC
 * @property {string | null} notas
 * @property {{ id: number, nombre: string }} recibidoPor
 * @property {{ fecha: string, motivo: string, anuladoPor: { id: number, nombre: string } } | null} anulacion - null si está vigente
 */

/**
 * Datos para registrar un pago (`POST /pedidos/{id}/pagos`). No puede superar el saldo.
 * @typedef {Object} DatosPago
 * @property {number} monto
 * @property {MetodoPago} metodo
 * @property {string} [fechaPago] - Fecha ISO con zona; no puede ser futura. Por defecto, ahora.
 * @property {string} [notas]
 */

/**
 * @typedef {Object} IngresoMensual
 * @property {string} mes - Formato "YYYY-MM"
 * @property {number} ingresoTotal
 * @property {number} cantidadPagos
 */

/**
 * Respuesta de `GET /finanzas/resumen`.
 * @typedef {Object} ResumenFinanzas
 * @property {string} mesActual - Formato "YYYY-MM"
 * @property {number} cobradoMesActual
 * @property {number} saldoPendiente
 * @property {number} pedidosActivos
 * @property {number} pedidosConSaldo
 * @property {IngresoMensual[]} ingresosMensuales - Del mes más antiguo al actual.
 */

export {};
