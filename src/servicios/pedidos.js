import { API_URL } from '../config/api';
import { segmento, solicitarConSesion } from './sesionApi';

/** @typedef {import('../entidades/pedido').Pedido} Pedido */
/** @typedef {import('../entidades/pedido').PedidoDetalle} PedidoDetalle */
/** @typedef {import('../entidades/pedido').DatosPedido} DatosPedido */
/** @typedef {import('../entidades/pedido').EstadoPedido} EstadoPedido */
/** @typedef {import('../entidades/pedido').TipoImagen} TipoImagen */
/** @typedef {import('../entidades/pago').Pago} Pago */
/** @typedef {import('../entidades/pago').DatosPago} DatosPago */

/** Estados en los que el pedido todavía se está trabajando. */
export const ESTADOS_ACTIVOS = /** @type {EstadoPedido[]} */ (['pendiente', 'en_proceso', 'listo']);
/** Estados que ya no cambian: no se editan ni aceptan pagos. */
export const ESTADOS_FINALES = /** @type {EstadoPedido[]} */ (['entregado', 'cancelado']);
export const TIPOS_IMAGEN = /** @type {TipoImagen[]} */ (['referencia', 'comprobante']);

const EXTENSIONES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

const comoFecha = (/** @type {Date | string | undefined} */ valor) => (valor instanceof Date ? valor.toISOString() : valor);

/**
 * @typedef {Object} FiltrosPedidos
 * @property {EstadoPedido | EstadoPedido[]} [estado] - Varios a la vez: `['pendiente', 'listo']`.
 * @property {import('../entidades/pedido').EstadoPago} [estadoPago]
 * @property {number} [clienteId]
 * @property {Date | string} [desde] - Entrega desde (incluida).
 * @property {Date | string} [hasta] - Entrega hasta; debe ser posterior a `desde`.
 * @property {string} [busqueda] - Cliente, teléfono o código (`DJ-1001`).
 * @property {'asc' | 'desc'} [orden] - Por fecha de entrega; por defecto `asc`.
 * @property {number} [pagina]
 * @property {number} [limite] - Máximo 100.
 */

/**
 * @param {FiltrosPedidos} [filtros]
 * @returns {Promise<import('../entidades/cliente').ListaPaginada<Pedido>>}
 */
export function listarPedidos(filtros = {}) {
  const { desde, hasta, busqueda, ...resto } = filtros;
  return solicitarConSesion('/pedidos', {
    consulta: { ...resto, desde: comoFecha(desde), hasta: comoFecha(hasta), busqueda: busqueda?.trim() },
  });
}

/** Detalle con el historial de pagos. @param {number} id @returns {Promise<PedidoDetalle>} */
export function obtenerPedido(id) {
  return solicitarConSesion(`/pedidos/${segmento(id)}`);
}

/**
 * Crea el pedido y, si llega `anticipo`, lo registra en la misma transacción.
 * @param {DatosPedido} datos
 * @returns {Promise<PedidoDetalle>}
 */
export function crearPedido(datos) {
  return solicitarConSesion('/pedidos', { metodo: 'POST', cuerpo: datos });
}

/**
 * Solo si no está entregado ni cancelado.
 * @param {number} id
 * @param {Partial<Omit<DatosPedido, 'anticipo'>>} cambios
 * @returns {Promise<PedidoDetalle>}
 */
export function actualizarPedido(id, cambios) {
  return solicitarConSesion(`/pedidos/${segmento(id)}`, { metodo: 'PATCH', cuerpo: cambios });
}

/**
 * Un cambio no permitido (por ejemplo, entregar con saldo) responde 409.
 * @param {number} id
 * @param {EstadoPedido} estado
 * @returns {Promise<PedidoDetalle>}
 */
export function cambiarEstadoPedido(id, estado) {
  return solicitarConSesion(`/pedidos/${segmento(id)}/estado`, { metodo: 'PATCH', cuerpo: { estado } });
}

/** @param {number} pedidoId @returns {Promise<Pago[]>} */
export function listarPagos(pedidoId) {
  return solicitarConSesion(`/pedidos/${segmento(pedidoId)}/pagos`);
}

/**
 * Un pago mayor que el saldo responde 409.
 * @param {number} pedidoId
 * @param {DatosPago} datos
 * @returns {Promise<Pago>}
 */
export function registrarPago(pedidoId, datos) {
  return solicitarConSesion(`/pedidos/${segmento(pedidoId)}/pagos`, { metodo: 'POST', cuerpo: datos });
}

/**
 * Los pagos no se borran: se anulan con un motivo y dejan de sumar.
 * @param {number} pedidoId
 * @param {number} pagoId
 * @param {string} motivo
 * @returns {Promise<Pago>}
 */
export function anularPago(pedidoId, pagoId, motivo) {
  return solicitarConSesion(`/pedidos/${segmento(pedidoId)}/pagos/${segmento(pagoId)}/anulacion`, {
    metodo: 'POST', cuerpo: { motivo: motivo.trim() },
  });
}

/** @param {unknown} tipo */
function exigirTipoImagen(tipo) {
  if (!TIPOS_IMAGEN.includes(/** @type {TipoImagen} */ (tipo))) {
    throw new Error(`Tipo de imagen no válido: ${String(tipo)}.`);
  }
}

/**
 * Sube o reemplaza la imagen de referencia o el comprobante (multipart, campo `imagen`).
 * La API acepta JPG, PNG o WEBP de hasta 5 MB y comprueba el formato por el contenido.
 * @param {number} pedidoId
 * @param {TipoImagen} tipo
 * @param {{ uri: string, mimeType?: string | null, fileName?: string | null }} imagen - Un asset de expo-image-picker.
 * @returns {Promise<void>}
 */
export async function subirImagen(pedidoId, tipo, imagen) {
  exigirTipoImagen(tipo);
  const mimeType = imagen.mimeType ?? 'image/jpeg';
  const formulario = new FormData();
  formulario.append('imagen', /** @type {any} */ ({
    uri: imagen.uri,
    name: imagen.fileName ?? `${tipo}.${EXTENSIONES[mimeType] ?? 'jpg'}`,
    type: mimeType,
  }));
  await solicitarConSesion(`/pedidos/${segmento(pedidoId)}/imagenes/${tipo}`, { metodo: 'PUT', formulario });
}

/** @param {number} pedidoId @param {TipoImagen} tipo @returns {Promise<void>} */
export async function quitarImagen(pedidoId, tipo) {
  exigirTipoImagen(tipo);
  await solicitarConSesion(`/pedidos/${segmento(pedidoId)}/imagenes/${tipo}`, { metodo: 'DELETE' });
}

/**
 * Fuente para `<Image>`: la imagen exige el token, así que va en los encabezados.
 * Devuelve null si el pedido no tiene esa imagen.
 * @param {Pedido} pedido
 * @param {TipoImagen} tipo
 * @param {string} token
 */
export function fuenteImagen(pedido, tipo, token) {
  const ruta = pedido.imagenes?.[tipo];
  return ruta ? { uri: `${API_URL}${ruta}`, headers: { Authorization: `Bearer ${token}` } } : null;
}
