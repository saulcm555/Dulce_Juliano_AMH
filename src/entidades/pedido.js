/**
 * @typedef {'pendiente' | 'en_proceso' | 'listo' | 'entregado' | 'cancelado'} EstadoPedido
 * Flujo: pendiente → en_proceso → listo → entregado. `entregado` y `cancelado` son finales.
 */

/** @typedef {'pendiente' | 'parcial' | 'pagado'} EstadoPago */

/**
 * @typedef {Object} EspecificacionesPedido
 * @property {string} tipoProducto
 * @property {string} sabor
 * @property {string | null} relleno
 * @property {number} porciones
 * @property {string} diseno
 */

/**
 * Pedido tal como lo devuelve la API. El dinero viene en dólares con hasta 2 decimales;
 * `montoPagado`, `saldoPendiente` y `estadoPago` los calcula el servidor a partir de los pagos.
 * @typedef {Object} Pedido
 * @property {number} id
 * @property {number} revision
 * @property {string} codigo - "DJ-" + (1000 + id), por ejemplo "DJ-1001".
 * @property {{ id: number, nombreCompleto: string, telefono: string }} cliente
 * @property {EspecificacionesPedido} especificaciones
 * @property {string} fechaEntrega - Fecha ISO UTC
 * @property {EstadoPedido} estado
 * @property {number} costoTotal
 * @property {number} montoPagado
 * @property {number} saldoPendiente
 * @property {EstadoPago} estadoPago
 * @property {string | null} notas
 * @property {{ referencia: string | null, comprobante: string | null }} imagenes - Rutas relativas a la API.
 * @property {{ id: number, nombre: string }} registradoPor
 * @property {string} creadoEn - Fecha ISO UTC
 * @property {string} actualizadoEn - Fecha ISO UTC
 */

/**
 * Detalle de un pedido (`GET /pedidos/{id}`): incluye su historial de pagos.
 * @typedef {Pedido & { pagos: import('./pago').Pago[] }} PedidoDetalle
 */

/**
 * Datos para crear un pedido (`POST /pedidos`). `fechaEntrega` debe ser futura y llevar zona
 * (`2027-01-10T14:00:00-05:00`). El anticipo se guarda en la misma transacción que el pedido.
 * @typedef {Object} DatosPedido
 * @property {number} clienteId
 * @property {string} tipoProducto
 * @property {string} sabor
 * @property {string} [relleno]
 * @property {number} porciones
 * @property {string} diseno
 * @property {string} fechaEntrega
 * @property {number} costoTotal
 * @property {string} [notas]
 * @property {{ monto: number, metodo: import('./pago').MetodoPago }} [anticipo]
 */

/** @typedef {'referencia' | 'comprobante'} TipoImagen */

export {};
