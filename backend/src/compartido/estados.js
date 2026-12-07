export const ESTADOS_PEDIDO = ['pendiente', 'en_proceso', 'listo', 'entregado', 'cancelado'];
export const ESTADOS_ACTIVOS = ['pendiente', 'en_proceso', 'listo'];
export const ESTADOS_FINALES = ['entregado', 'cancelado'];
export const ESTADOS_PAGO = ['pendiente', 'parcial', 'pagado'];
export const METODOS_PAGO = ['efectivo', 'transferencia', 'tarjeta'];

/** Cambios de estado permitidos. Se puede retroceder un paso por error, pero los estados finales no cambian. */
export const TRANSICIONES = {
  pendiente: ['en_proceso', 'cancelado'],
  en_proceso: ['pendiente', 'listo', 'cancelado'],
  listo: ['en_proceso', 'entregado', 'cancelado'],
  entregado: [],
  cancelado: [],
};

export const esFinal = (estado) => ESTADOS_FINALES.includes(estado);
