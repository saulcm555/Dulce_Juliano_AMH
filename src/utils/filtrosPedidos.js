import { ESTADOS_ACTIVOS } from '../servicios/pedidos';
import { fechaDeClave, inicioDelDiaSiguiente } from './formato';

/** @typedef {'Activos' | 'Hoy' | 'Historial'} Filtro */

/** Máximo que acepta la API por página. */
export const LIMITE_PEDIDOS = 100;

/**
 * Traduce cada pestaña a los filtros de la API.
 * - Activos: por entregar (pendiente, en proceso, listo), del más próximo al más lejano.
 * - Hoy: todo lo que se entrega hoy, incluso lo ya entregado; no los cancelados.
 * - Historial: entregados y cancelados, del más reciente al más antiguo.
 * @param {Filtro} filtro
 * @param {string} dia - Clave del día local ("2027-01-10").
 * @param {string} busqueda
 * @returns {import('../servicios/pedidos').FiltrosPedidos}
 */
export function filtrosDePestana(filtro, dia, busqueda) {
  const base = { busqueda: busqueda.trim() || undefined, limite: LIMITE_PEDIDOS };
  if (filtro === 'Hoy') {
    const inicio = fechaDeClave(dia);
    return {
      ...base,
      estado: [...ESTADOS_ACTIVOS, 'entregado'],
      desde: inicio.toISOString(),
      hasta: inicioDelDiaSiguiente(inicio).toISOString(),
    };
  }
  if (filtro === 'Historial') return { ...base, estado: ['entregado', 'cancelado'], orden: 'desc' };
  return { ...base, estado: ESTADOS_ACTIVOS };
}
