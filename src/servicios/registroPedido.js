import { ErrorApi } from './api';
import { crearCliente } from './clientes';
import { crearPedido, subirImagen, TIPOS_IMAGEN } from './pedidos';

/** @typedef {import('../entidades/cliente').Cliente} Cliente */
/** @typedef {import('../entidades/pedido').PedidoDetalle} PedidoDetalle */
/** @typedef {import('../entidades/pedido').TipoImagen} TipoImagen */
/** @typedef {import('../components/NuevoPedidoModal').RegistroPedido} RegistroPedido */

/**
 * @typedef {Object} ResultadoRegistro
 * @property {201} status - Confirmación del registro.
 * @property {PedidoDetalle} pedido
 * @property {{ tipo: TipoImagen, mensaje: string, status: number }[]} imagenesFallidas - El pedido se guardó, pero estas no.
 */

/**
 * Los errores de POST /clientes nombran los campos sin prefijo (`telefono`); en el formulario del
 * pedido son `cliente.telefono`. Un 409 (teléfono repetido) no trae campos y se asigna al teléfono.
 * @param {unknown} error
 */
function errorDeCliente(error) {
  if (!(error instanceof ErrorApi)) return error;
  if (error.status === 400) {
    const errores = Object.fromEntries(Object.entries(error.errores).map(([campo, mensaje]) => [`cliente.${campo}`, mensaje]));
    return new ErrorApi(error.message, 400, errores);
  }
  if (error.status === 409) return new ErrorApi(error.message, 409, { 'cliente.telefono': error.message });
  return error;
}

/**
 * Registra un pedido completo en tres pasos:
 * 1. Crea el cliente si es nuevo. Se avisa con `alCrearCliente` para que el formulario lo use como
 *    cliente elegido: si el paso 2 falla, el reintento no intenta crearlo otra vez (sería un 409).
 * 2. Crea el pedido con su anticipo (la API lo guarda en una sola transacción).
 * 3. Sube las imágenes. Si una falla, el pedido ya existe: no se revierte, se informa cuál faltó.
 * @param {RegistroPedido} registro
 * @param {{ cuentaId?: number, alCrearCliente?: (cliente: Cliente) => void }} [opciones]
 * @returns {Promise<ResultadoRegistro>}
 */
export async function registrarPedido({ clienteNuevo, pedido, imagenes }, { alCrearCliente, cuentaId } = {}) {
  let clienteId = pedido.clienteId;
  if (clienteNuevo) {
    let cliente;
    try {
      cliente = await crearCliente(clienteNuevo, cuentaId);
    } catch (error) {
      throw errorDeCliente(error);
    }
    clienteId = cliente.id;
    alCrearCliente?.(cliente);
  }

  const creado = await crearPedido({ ...pedido, clienteId }, cuentaId);

  const imagenesFallidas = [];
  for (const tipo of TIPOS_IMAGEN) {
    const imagen = imagenes?.[tipo];
    if (!imagen) continue;
    try {
      await subirImagen(creado.id, tipo, imagen);
    } catch (error) {
      // Incluye el 401: el pedido ya existe, así que se informa como imagen pendiente y quien
      // llama revisa la sesión con `status`.
      imagenesFallidas.push({
        tipo,
        mensaje: error instanceof Error ? error.message : 'No se pudo subir.',
        status: error instanceof ErrorApi ? error.status : 0,
      });
    }
  }

  return { status: 201, pedido: creado, imagenesFallidas };
}
