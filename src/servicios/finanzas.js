import { solicitarConSesion } from './sesionApi';

/**
 * Cobrado del mes, saldo pendiente, pedidos activos e ingresos de los últimos `meses` (1 a 24).
 * Los meses se cortan con la hora del negocio configurada en el backend.
 * @param {{ meses?: number }} [opciones]
 * @returns {Promise<import('../entidades/pago').ResumenFinanzas>}
 */
export function obtenerResumenFinanzas({ meses } = {}) {
  return solicitarConSesion('/finanzas/resumen', { consulta: { meses } });
}
