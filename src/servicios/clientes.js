import { segmento, solicitarConSesion } from './sesionApi';

/** @typedef {import('../entidades/cliente').Cliente} Cliente */
/** @typedef {import('../entidades/cliente').DatosCliente} DatosCliente */

/**
 * Lista alfabética de clientes. `busqueda` encuentra por nombre (sin importar tildes) o teléfono.
 * @param {{ busqueda?: string, pagina?: number, limite?: number }} [filtros]
 * @returns {Promise<import('../entidades/cliente').ListaPaginada<Cliente>>}
 */
export function listarClientes({ busqueda, pagina, limite } = {}) {
  return solicitarConSesion('/clientes', { consulta: { busqueda: busqueda?.trim(), pagina, limite } });
}

/** @param {number} id @returns {Promise<Cliente>} */
export function obtenerCliente(id) {
  return solicitarConSesion(`/clientes/${segmento(id)}`);
}

/**
 * Un teléfono repetido responde 409 con el mensaje para mostrar.
 * @param {DatosCliente} datos
 * @returns {Promise<Cliente>}
 * @param {number} [cuentaId]
 */
export function crearCliente(datos, cuentaId = undefined) {
  return solicitarConSesion('/clientes', { metodo: 'POST', cuerpo: datos, cuentaId });
}

/** @param {number} id @param {Partial<DatosCliente>} cambios @returns {Promise<Cliente>} */
export function actualizarCliente(id, cambios) {
  return solicitarConSesion(`/clientes/${segmento(id)}`, { metodo: 'PATCH', cuerpo: cambios });
}

/**
 * Un cliente con pedidos no se elimina: la API responde 409.
 * @param {number} id
 * @returns {Promise<void>}
 */
export async function eliminarCliente(id) {
  await solicitarConSesion(`/clientes/${segmento(id)}`, { metodo: 'DELETE' });
}
