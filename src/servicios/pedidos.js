import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { API_URL } from '../config/api';
import { prepararImagen } from './imagenes';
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
/** Una foto por Wi-Fi puede tardar más que una consulta; 15 s cortaba subidas que iban bien. */
export const TIEMPO_LIMITE_SUBIDA_MS = 60000;

const comoFecha = (/** @type {Date | string | undefined} */ valor) => (valor instanceof Date ? valor.toISOString() : valor);

/**
 * @typedef {Object} FiltrosPedidos
 * @property {EstadoPedido | EstadoPedido[]} [estado] - Varios a la vez: `['pendiente', 'listo']`.
 * @property {import('../entidades/pedido').EstadoPago} [estadoPago]
 * @property {number} [clienteId]
 * @property {Date | string} [desde] - Entrega desde (incluida).
 * @property {Date | string} [hasta] - Entrega hasta; debe ser posterior a `desde`.
 * @property {string} [busqueda] - Nombre del cliente (sin importar tildes), tipo de producto, sabor o código
 *   (`DJ-1001`). La API no busca pedidos por teléfono; para eso se busca el cliente en Clientes.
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
 * @param {number} [cuentaId]
 */
export function crearPedido(datos, cuentaId = undefined) {
  return solicitarConSesion('/pedidos', { metodo: 'POST', cuerpo: datos, cuentaId });
}

/**
 * Solo si no está entregado ni cancelado.
 * @param {number} id
 * @param {Partial<Omit<DatosPedido, 'anticipo'>>} cambios
 * @param {number} [revision]
 * @returns {Promise<PedidoDetalle>}
 */
export function actualizarPedido(id, cambios, revision = undefined) {
  return solicitarConSesion(`/pedidos/${segmento(id)}`, { metodo: 'PATCH', cuerpo: cambios, revision });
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
 * @param {number} [cuentaId]
 */
export function registrarPago(pedidoId, datos, cuentaId = undefined) {
  return solicitarConSesion(`/pedidos/${segmento(pedidoId)}/pagos`, { metodo: 'POST', cuerpo: datos, cuentaId });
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
 * La API acepta JPG, PNG o WEBP de hasta 5 MB y comprueba el formato por el contenido; antes de
 * enviarla se reduce y comprime (`prepararImagen`) para no superar ese límite ni el tiempo de espera.
 * @param {number} pedidoId
 * @param {TipoImagen} tipo
 * @param {{ uri: string, width?: number, height?: number, mimeType?: string | null, fileName?: string | null }} original
 *   Un asset de expo-image-picker.
 * @returns {Promise<void>}
 */
export async function subirImagen(pedidoId, tipo, original) {
  exigirTipoImagen(tipo);
  const imagen = await prepararImagen(original);
  const mimeType = imagen.mimeType ?? 'image/jpeg';
  const nombre = imagen.fileName ?? `${tipo}.${EXTENSIONES[mimeType] ?? 'jpg'}`;
  const formulario = new FormData();
  if (Platform.OS === 'web') {
    // En el navegador FormData necesita el archivo como Blob.
    const archivo = await (await fetch(imagen.uri)).blob();
    formulario.append('imagen', archivo, nombre);
  } else {
    // Desde SDK 58 el fetch global es expo/fetch, que no acepta el objeto { uri, name, type } de
    // React Native ("Unsupported FormDataPart implementation"). Un File de expo-file-system sí:
    // expo/fetch lee sus bytes y usa su nombre y su tipo MIME en la parte del formulario.
    formulario.append('imagen', /** @type {any} */ (new File(imagen.uri)));
  }
  await solicitarConSesion(`/pedidos/${segmento(pedidoId)}/imagenes/${tipo}`, {
    metodo: 'PUT', formulario, tiempoLimiteMs: TIEMPO_LIMITE_SUBIDA_MS,
  });
}

/** @param {number} pedidoId @param {TipoImagen} tipo @returns {Promise<void>} */
export async function quitarImagen(pedidoId, tipo) {
  exigirTipoImagen(tipo);
  await solicitarConSesion(`/pedidos/${segmento(pedidoId)}/imagenes/${tipo}`, { metodo: 'DELETE' });
}

/**
 * Fuente para `<Image>`: la imagen exige el token, así que va en los encabezados.
 * Devuelve null si el pedido no tiene esa imagen. La ruta lleva `?v=actualizadoEn` (la API cambia
 * esa fecha al subir una foto y no usa el parámetro): así el teléfono no muestra una foto anterior
 * guardada en caché con la misma dirección.
 * @param {Pedido} pedido
 * @param {TipoImagen} tipo
 * @param {string} token
 */
export function fuenteImagen(pedido, tipo, token) {
  const ruta = pedido.imagenes?.[tipo];
  if (!ruta) return null;
  const version = pedido.actualizadoEn ? `?v=${encodeURIComponent(pedido.actualizadoEn)}` : '';
  return { uri: `${API_URL}${ruta}${version}`, headers: { Authorization: `Bearer ${token}` } };
}
/** @param {number} id @param {number} revision @returns {Promise<void>} */
export async function eliminarPedido(id, revision) {
  await solicitarConSesion(`/pedidos/${segmento(id)}`, { metodo: 'DELETE', revision });
}
