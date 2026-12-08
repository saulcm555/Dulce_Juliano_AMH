import { listarClientes } from '../servicios/clientes';
import { obtenerResumenFinanzas } from '../servicios/finanzas';
import { listarPedidos, obtenerPedido } from '../servicios/pedidos';
import { useConsulta } from './useConsulta';

// Las listas sin búsqueda y el resumen se guardan en el teléfono para verlos sin conexión.
// Las búsquedas no, para no llenar el almacenamiento con cada texto escrito.

/** @typedef {import('../servicios/pedidos').FiltrosPedidos} FiltrosPedidos */

/** Pedidos según los filtros de la API, ordenados por fecha de entrega. @param {FiltrosPedidos} [filtros] */
export function usePedidos(filtros = {}) {
  return useConsulta(`pedidos:${JSON.stringify(filtros)}`, () => listarPedidos(filtros), {
    guardarSinConexion: !filtros.busqueda,
  });
}

/** Detalle de un pedido con su historial de pagos. @param {number} id */
export function usePedido(id) {
  return useConsulta(`pedido:${id}`, () => obtenerPedido(id), { esVacio: () => false });
}

/** Clientes en orden alfabético. @param {{ busqueda?: string, pagina?: number, limite?: number }} [filtros] */
export function useClientes(filtros = {}) {
  return useConsulta(`clientes:${JSON.stringify(filtros)}`, () => listarClientes(filtros), {
    guardarSinConexion: !filtros.busqueda,
  });
}

/** Resumen de Finanzas; nunca se considera vacío porque siempre trae los meses pedidos. @param {{ meses?: number }} [opciones] */
export function useResumenFinanzas(opciones = {}) {
  return useConsulta(`finanzas:${JSON.stringify(opciones)}`, () => obtenerResumenFinanzas(opciones), {
    esVacio: () => false,
    guardarSinConexion: true,
  });
}
