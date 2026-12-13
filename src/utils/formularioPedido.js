/**
 * Valores, validación y armado del formulario "Nuevo pedido". Los nombres de los errores son los
 * mismos que usa la API en sus 400 (`sabor`, `anticipo.monto`, `cliente.telefono`…), así un error
 * del servidor se muestra en el mismo campo que uno detectado en el teléfono.
 * Los límites copian las reglas del backend (backend/src/modulos/pedidos/servicio.js y clientes).
 */

/** @typedef {import('../entidades/pago').MetodoPago} MetodoPago */
/** @typedef {import('../entidades/cliente').Cliente} Cliente */

export const TIPOS_PRODUCTO = ['Pastel', 'Torta', 'Cupcakes', 'Bocaditos', 'Postre'];
export const METODOS_PAGO = /** @type {MetodoPago[]} */ (['efectivo', 'transferencia', 'tarjeta']);
export const ETIQUETAS_METODO = { efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta' };

const MONTO_MAXIMO = 100000;

/**
 * @typedef {Object} ValoresPedido
 * @property {Pick<Cliente, 'id' | 'nombreCompleto' | 'telefono'> | null} cliente - Cliente existente elegido.
 * @property {boolean} clienteEsNuevo - true si se registrará un cliente nuevo con los cuatro campos siguientes.
 * @property {string} nombreClienteNuevo
 * @property {string} telefonoClienteNuevo
 * @property {string} ubicacionClienteNuevo - Opcional.
 * @property {string} descripcionClienteNuevo - Opcional; la API la guarda en `notas`.
 * @property {string} tipoProducto
 * @property {string} sabor
 * @property {string} relleno
 * @property {string} porciones - Texto del campo; se convierte a entero al validar.
 * @property {string} diseno
 * @property {Date | null} fechaEntrega
 * @property {string} costoTotal - "35" o "35,50".
 * @property {string} anticipo - Vacío si no dejó abono.
 * @property {MetodoPago} metodoAnticipo
 * @property {string} notas
 */

/** @returns {ValoresPedido} */
export function valoresIniciales() {
  return {
    cliente: null,
    clienteEsNuevo: false,
    nombreClienteNuevo: '',
    telefonoClienteNuevo: '',
    ubicacionClienteNuevo: '',
    descripcionClienteNuevo: '',
    tipoProducto: TIPOS_PRODUCTO[0],
    sabor: '',
    relleno: '',
    porciones: '',
    diseno: '',
    fechaEntrega: null,
    costoTotal: '',
    anticipo: '',
    metodoAnticipo: 'efectivo',
    notas: '',
  };
}

/**
 * Convierte "35", "35,5" o "1.234,50" a número. Devuelve NaN si no es un monto con hasta 2 decimales.
 * @param {string} texto
 */
export function parsearMonto(texto) {
  let limpio = texto.trim().replace(/\s|\$/g, '');
  if (!limpio) return NaN;
  // Con coma decimal, los puntos son de miles ("1.234,50"); sin coma, el punto es decimal ("35.50").
  if (limpio.includes(',')) limpio = limpio.replace(/\./g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return NaN;
  return Number(limpio);
}

/**
 * Lo que faltará por cobrar según lo escrito, o null si todavía no hay montos válidos.
 * @param {Pick<ValoresPedido, 'costoTotal' | 'anticipo'>} valores
 */
export function saldoDelFormulario({ costoTotal, anticipo }) {
  const costo = parsearMonto(costoTotal);
  const abono = anticipo.trim() ? parsearMonto(anticipo) : 0;
  return Number.isNaN(costo) || Number.isNaN(abono) ? null : Math.max(0, Math.round((costo - abono) * 100) / 100);
}

const recortar = (/** @type {string} */ texto) => texto.trim().replace(/\s+/g, ' ');
const digitosTelefono = (/** @type {string} */ texto) => texto.replace(/[\s().-]/g, '');

/** @param {string} texto @param {number} max @param {number} [min] */
function errorTexto(texto, max, min = 1) {
  const limpio = recortar(texto);
  if (!limpio) return 'Es obligatorio.';
  if (limpio.length < min) return `Debe tener al menos ${min} caracteres.`;
  if (limpio.length > max) return `Debe tener como máximo ${max} caracteres.`;
  return null;
}

/** @param {string} texto */
function errorMonto(texto) {
  const monto = parsearMonto(texto);
  if (Number.isNaN(monto)) return 'Escribe un monto válido, por ejemplo 35 o 35,50.';
  if (monto <= 0) return 'Debe ser mayor que 0.';
  if (monto > MONTO_MAXIMO) return 'El monto es demasiado alto.';
  return null;
}

/**
 * Revisa todo el formulario y devuelve un mensaje por campo con problemas (vacío si está bien).
 * @param {ValoresPedido} valores
 * @param {Date} [ahora]
 * @returns {Record<string, string>}
 */
export function validarPedido(valores, ahora = new Date()) {
  /** @type {Record<string, string | null>} */
  const errores = {};

  if (valores.clienteEsNuevo) {
    Object.assign(errores, validarCliente(valores));
  } else if (!valores.cliente) {
    errores.clienteId = 'Elige un cliente o registra uno nuevo.';
  }

  errores.tipoProducto = errorTexto(valores.tipoProducto, 60);
  errores.sabor = errorTexto(valores.sabor, 60);
  errores.relleno = valores.relleno.trim() ? errorTexto(valores.relleno, 60) : null;
  errores.diseno = valores.diseno.trim() ? (valores.diseno.trim().length > 500 ? 'Debe tener como máximo 500 caracteres.' : null)
    : 'Describe el diseño o la decoración.';
  errores.notas = valores.notas.trim().length > 500 ? 'Debe tener como máximo 500 caracteres.' : null;

  const porciones = Number(valores.porciones.trim());
  errores.porciones = !valores.porciones.trim() ? 'Es obligatorio.'
    : !Number.isInteger(porciones) || porciones < 1 || porciones > 1000 ? 'Escribe un número entero entre 1 y 1000.'
      : null;

  if (!valores.fechaEntrega) errores.fechaEntrega = 'Elige la fecha y la hora de entrega.';
  else if (valores.fechaEntrega.getTime() <= ahora.getTime()) errores.fechaEntrega = 'La entrega debe ser después de este momento.';

  errores.costoTotal = errorMonto(valores.costoTotal);
  if (valores.anticipo.trim()) {
    errores['anticipo.monto'] = errorMonto(valores.anticipo);
    const costo = parsearMonto(valores.costoTotal);
    if (!errores['anticipo.monto'] && !errores.costoTotal && parsearMonto(valores.anticipo) > costo) {
      errores['anticipo.monto'] = 'El abono no puede superar el costo total.';
    }
  }

  return /** @type {Record<string, string>} */ (Object.fromEntries(Object.entries(errores).filter(([, mensaje]) => mensaje)));
}

/**
 * Datos listos para la API. Llamar solo después de `validarPedido` sin errores.
 * `clienteNuevo` viene cuando primero hay que crear al cliente; en ese caso `pedido.clienteId`
 * se completa con el id que devuelva la API.
 * @param {ValoresPedido} valores
 * @returns {{
 *   clienteNuevo: import('../entidades/cliente').DatosCliente | null,
 *   pedido: Omit<import('../entidades/pedido').DatosPedido, 'clienteId'> & { clienteId: number | null },
 * }}
 */
export function armarDatosPedido(valores) {
  const pedido = {
    clienteId: valores.clienteEsNuevo ? null : valores.cliente.id,
    tipoProducto: recortar(valores.tipoProducto),
    sabor: recortar(valores.sabor),
    ...(valores.relleno.trim() ? { relleno: recortar(valores.relleno) } : {}),
    porciones: Number(valores.porciones.trim()),
    diseno: valores.diseno.trim(),
    fechaEntrega: valores.fechaEntrega.toISOString(),
    costoTotal: parsearMonto(valores.costoTotal),
    ...(valores.notas.trim() ? { notas: valores.notas.trim() } : {}),
    ...(valores.anticipo.trim()
      ? { anticipo: { monto: parsearMonto(valores.anticipo), metodo: valores.metodoAnticipo } }
      : {}),
  };
  const clienteNuevo = valores.clienteEsNuevo
    ? datosCliente(valores)
    : null;
  return { clienteNuevo, pedido };
}

/**
 * Une el día de `fecha` con la hora de `hora` (hora local). Si no hay hora previa usa las 10:00.
 * @param {Date} fecha
 * @param {Date | null} hora
 */
export function conDia(fecha, hora) {
  const base = hora ?? new Date(2000, 0, 1, 10, 0);
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), base.getHours(), base.getMinutes());
}

/**
 * Une la hora de `hora` con el día de `fecha`. Si aún no hay día usa mañana.
 * @param {Date} hora
 * @param {Date | null} fecha
 * @param {Date} [ahora]
 */
export function conHora(hora, fecha, ahora = new Date()) {
  const dia = fecha ?? new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
  return new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), hora.getHours(), hora.getMinutes());
}

/**
 * Lee "2027-01-10" y "14:30" escritos a mano (web). Devuelve null si falta algo o la fecha no existe.
 * @param {string} dia
 * @param {string} hora
 */
export function leerFechaHora(dia, hora) {
  const fecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia.trim());
  const reloj = /^(\d{1,2}):(\d{2})$/.exec(hora.trim());
  if (!fecha || !reloj) return null;
  const [anio, mes, d] = fecha.slice(1).map(Number);
  const [h, m] = reloj.slice(1).map(Number);
  if (h > 23 || m > 59) return null;
  const resultado = new Date(anio, mes - 1, d, h, m);
  const existe = resultado.getFullYear() === anio && resultado.getMonth() === mes - 1 && resultado.getDate() === d;
  return existe ? resultado : null;
}
/** @param {import('../entidades/pedido').Pedido} pedido @returns {ValoresPedido} */
export function valoresEdicion(pedido) {
  return {
    ...valoresIniciales(), ...pedido.especificaciones, cliente: pedido.cliente,
    relleno: pedido.especificaciones.relleno ?? '', porciones: String(pedido.especificaciones.porciones),
    notas: pedido.notas ?? '', fechaEntrega: new Date(pedido.fechaEntrega), costoTotal: String(pedido.costoTotal),
  };
}

/** Compara la representación normalizada. Los campos opcionales vaciados se envían como null. */
export function cambiosPedido(original, valores) {
  const previo = armarDatosPedido(valoresEdicion(original)).pedido;
  const actual = armarDatosPedido(valores).pedido;
  return Object.fromEntries(Object.keys({ ...previo, ...actual })
    .filter((campo) => campo !== 'anticipo' && previo[campo] !== actual[campo])
    .map((campo) => [campo, actual[campo] ?? null]));
}


export function validarCliente(valores) {
  const errores = {};
  errores['cliente.nombreCompleto'] = errorTexto(valores.nombreClienteNuevo, 120, 2);
  errores['cliente.telefono'] = /^\+?\d{7,15}$/.test(digitosTelefono(valores.telefonoClienteNuevo))
    ? null
    : 'Ingresa un teléfono de 7 a 15 dígitos.';
  errores['cliente.ubicacion'] = valores.ubicacionClienteNuevo.trim() ? errorTexto(valores.ubicacionClienteNuevo, 200) : null;
  errores['cliente.notas'] = valores.descripcionClienteNuevo.trim().length > 500 ? 'Debe tener como máximo 500 caracteres.' : null;
  return Object.fromEntries(Object.entries(errores).filter(([, texto]) => texto));
}

export function datosCliente(valores) {
  return {
    nombreCompleto: recortar(valores.nombreClienteNuevo),
    telefono: digitosTelefono(valores.telefonoClienteNuevo),
    ...(valores.ubicacionClienteNuevo.trim() ? { ubicacion: recortar(valores.ubicacionClienteNuevo) } : {}),
    ...(valores.descripcionClienteNuevo.trim() ? { notas: valores.descripcionClienteNuevo.trim() } : {}),
  };
}
