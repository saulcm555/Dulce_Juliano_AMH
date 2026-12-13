/**
 * Formatos para mostrar datos de la API. Las fechas llegan en UTC y se muestran con la hora del
 * teléfono. No se usa Intl para que el resultado sea igual en Android, iOS, web y pruebas.
 */

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MS_POR_DIA = 24 * 60 * 60 * 1000;

/** @typedef {import('../entidades/pedido').Pedido} Pedido */
/** @typedef {import('../entidades/pedido').EstadoPedido} EstadoPedido */

/** "$1.234,50" con coma decimal, como se escribe en Ecuador. @param {number} monto */
export function formatoDinero(monto) {
  const [enteros, decimales] = Math.abs(monto).toFixed(2).split('.');
  const conMiles = enteros.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${monto < 0 ? '-' : ''}$${conMiles},${decimales}`;
}

/** Medianoche local del día de `fecha`. @param {Date} fecha */
export function inicioDelDia(fecha) {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
}

/** Medianoche local del día siguiente; sirve como límite `hasta` (excluido) de la API. @param {Date} fecha */
export function inicioDelDiaSiguiente(fecha) {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + 1);
}

/** "2027-01-10" según la hora del teléfono. Sirve para saber si cambió el día. @param {Date} fecha */
export function claveDelDia(fecha) {
  const dos = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

/** Medianoche local a partir de una clave "2027-01-10". @param {string} clave */
export function fechaDeClave(clave) {
  const [anio, mes, dia] = clave.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

/** "1 pedido" / "3 pedidos". @param {number} cantidad @param {string} singular @param {string} plural */
export function contar(cantidad, singular, plural) {
  return `${cantidad} ${cantidad === 1 ? singular : plural}`;
}

/** "14:05". @param {Date} fecha */
export function formatoHora(fecha) {
  return `${String(fecha.getHours()).padStart(2, '0')}:${String(fecha.getMinutes()).padStart(2, '0')}`;
}

/**
 * "Hoy", "Mañana", "Ayer" o "lun 12 ene" (con el año si no es el actual).
 * @param {Date} fecha
 * @param {Date} [ahora]
 */
export function formatoDia(fecha, ahora = new Date()) {
  const dias = Math.round((inicioDelDia(fecha).getTime() - inicioDelDia(ahora).getTime()) / MS_POR_DIA);
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  if (dias === -1) return 'Ayer';
  const anio = fecha.getFullYear() === ahora.getFullYear() ? '' : ` ${fecha.getFullYear()}`;
  return `${DIAS[fecha.getDay()]} ${fecha.getDate()} ${MESES[fecha.getMonth()]}${anio}`;
}

/** "14:00 · Hoy". @param {string} fechaIso @param {Date} [ahora] */
export function formatoEntrega(fechaIso, ahora = new Date()) {
  const fecha = new Date(fechaIso);
  return `${formatoHora(fecha)} · ${formatoDia(fecha, ahora)}`;
}

export const ETIQUETAS_ESTADO = /** @type {Record<EstadoPedido, string>} */ ({
  pendiente: 'Pendiente',
  en_proceso: 'En proceso',
  listo: 'Listo',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
});

/** Activo y con la hora de entrega ya pasada. @param {Pedido} pedido @param {Date} [ahora] */
export function estaAtrasado(pedido, ahora = new Date()) {
  const activo = pedido.estado !== 'entregado' && pedido.estado !== 'cancelado';
  return activo && new Date(pedido.fechaEntrega).getTime() < ahora.getTime();
}

/** Cómo lee un pedido el lector de pantalla. @param {Pedido} pedido @param {Date} [ahora] */
export function etiquetaPedido(pedido, ahora = new Date()) {
  const estado = ETIQUETAS_ESTADO[pedido.estado] ?? pedido.estado;
  const atraso = estaAtrasado(pedido, ahora) ? ', atrasado' : '';
  return `Pedido ${pedido.codigo} de ${pedido.cliente.nombreCompleto}, ${formatoEntrega(pedido.fechaEntrega, ahora)}, ${estado}${atraso}`;
}

/** "Pagado" o "Saldo $15,00". Un pedido cancelado no tiene saldo. @param {Pedido} pedido */
export function textoSaldo(pedido) {
  if (pedido.estado === 'cancelado') return 'Sin saldo';
  return pedido.estadoPago === 'pagado' ? 'Pagado' : `Saldo ${formatoDinero(pedido.saldoPendiente)}`;
}

/** "Pastel · Chocolate · 20 porciones". @param {Pedido} pedido */
export function textoProducto({ especificaciones: e }) {
  return `${e.tipoProducto} · ${e.sabor} · ${e.porciones} ${e.porciones === 1 ? 'porción' : 'porciones'}`;
}

const DIAS_LARGOS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES_LARGOS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

/** "10 oct", o "10 oct 2025" si no es del año actual. @param {Date} fecha @param {Date} [ahora] */
export function formatoFechaCorta(fecha, ahora = new Date()) {
  const anio = fecha.getFullYear() === ahora.getFullYear() ? '' : ` ${fecha.getFullYear()}`;
  return `${fecha.getDate()} ${MESES[fecha.getMonth()]}${anio}`;
}

/** "2026-12" → "Diciembre 2026". @param {string} mes */
export function nombreMes(mes) {
  const [anio, numero] = mes.split('-').map(Number);
  return `${MESES_LARGOS[numero - 1]} ${anio}`;
}

/** "Jueves 10 de diciembre". @param {Date} fecha */
export function formatoFechaLarga(fecha) {
  return `${DIAS_LARGOS[fecha.getDay()]} ${fecha.getDate()} de ${MESES_LARGOS[fecha.getMonth()].toLowerCase()}`;
}

/** "sáb 12 dic" → "Sáb 12 dic". @param {string} texto */
export function conMayuscula(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "2026-12" → "Dic". @param {string} mes */
export function mesCorto(mes) {
  return conMayuscula(MESES[Number(mes.split('-')[1]) - 1]);
}

/**
 * Muestra solo el inicio y el final del teléfono en las listas: "09 · · · · 214".
 * La búsqueda por teléfono sigue funcionando con el número completo.
 * @param {string} telefono
 */
export function enmascararTelefono(telefono) {
  const digitos = telefono.replace(/\D/g, '');
  if (digitos.length < 7) return telefono;
  return `${digitos.slice(0, 2)} · · · · ${digitos.slice(-3)}`;
}

/**
 * "2 pedidos activos", "último pedido: 10 oct" o "Sin pedidos".
 * @param {import('../entidades/cliente').Cliente} cliente
 * @param {Date} [ahora]
 */
export function textoActividadCliente(cliente, ahora = new Date()) {
  if (cliente.pedidosActivos > 0) return contar(cliente.pedidosActivos, 'pedido activo', 'pedidos activos');
  if (cliente.ultimaEntrega) return `último pedido: ${formatoFechaCorta(new Date(cliente.ultimaEntrega), ahora)}`;
  return 'Sin pedidos todavía';
}
