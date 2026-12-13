import { formatoDinero } from './formato';
import { parsearMonto } from './formularioPedido';

/** @typedef {import('../entidades/pedido').EstadoPedido} EstadoPedido */
/** @typedef {import('../entidades/pedido').PedidoDetalle} PedidoDetalle */

/**
 * Cambios de estado que ofrece la pantalla, en el mismo orden de las reglas del backend
 * (backend/src/compartido/estados.js): avanzar un paso, retroceder uno o cancelar.
 * `entregado` y `cancelado` son finales.
 * @type {Record<EstadoPedido, { estado: EstadoPedido, texto: string }[]>}
 */
export const ACCIONES_ESTADO = {
  pendiente: [{ estado: 'en_proceso', texto: 'Empezar a preparar' }],
  en_proceso: [
    { estado: 'listo', texto: 'Marcar como listo' },
    { estado: 'pendiente', texto: 'Volver a pendiente' },
  ],
  listo: [
    { estado: 'entregado', texto: 'Marcar como entregado' },
    { estado: 'en_proceso', texto: 'Volver a en proceso' },
  ],
  entregado: [],
  cancelado: [],
};

export const ETIQUETAS_TIPO_PAGO = { anticipo: 'Anticipo', abono: 'Abono', liquidacion: 'Liquidación' };

/** @param {EstadoPedido} estado */
export const esFinal = (estado) => estado === 'entregado' || estado === 'cancelado';

/**
 * Por qué no se puede pasar a `destino`, o null si se puede. Para entregar, el saldo debe ser 0.
 * @param {PedidoDetalle} pedido
 * @param {EstadoPedido} destino
 */
export function motivoBloqueoEstado(pedido, destino) {
  if (destino === 'entregado' && pedido.saldoPendiente > 0) {
    return `Cobra el saldo de ${formatoDinero(pedido.saldoPendiente)} antes de entregar.`;
  }
  return null;
}

/**
 * Valida el monto de un abono: positivo, con hasta 2 decimales y no mayor que el saldo.
 * @param {string} texto
 * @param {number} saldo
 * @returns {string | null} Mensaje de error o null.
 */
export function validarAbono(texto, saldo) {
  if (!texto.trim()) return 'Escribe el monto del abono.';
  const monto = parsearMonto(texto);
  if (Number.isNaN(monto)) return 'Escribe un monto válido, por ejemplo 15 o 15,50.';
  if (monto <= 0) return 'Debe ser mayor que 0.';
  if (Math.round(monto * 100) > Math.round(saldo * 100)) return `No puede superar el saldo de ${formatoDinero(saldo)}.`;
  return null;
}

/**
 * El motivo de una anulación queda en el historial: entre 3 y 300 caracteres, como exige la API.
 * @param {string} texto
 * @returns {string | null}
 */
export function validarMotivo(texto) {
  const limpio = texto.trim().replace(/\s+/g, ' ');
  if (limpio.length < 3) return 'Explica en pocas palabras por qué se anula (mínimo 3 caracteres).';
  if (limpio.length > 300) return 'Debe tener como máximo 300 caracteres.';
  return null;
}
