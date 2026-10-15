import type { CamposAuditoria, FechaISO, ID } from './comun';
import type { EstadoPago } from './pago';

export type EstadoPedido = 'pendiente' | 'en_proceso' | 'listo' | 'entregado' | 'cancelado';

export type CanalPedido = 'presencial' | 'whatsapp';

/** Especificaciones técnicas del producto */
export interface EspecificacionesPedido {
  tipoProducto: string;
  sabor: string;
  relleno?: string;
  porciones: number;
  diseno: string;
  imagenReferenciaUrl?: string;
}

export interface Pedido extends CamposAuditoria {
  id: ID;
  /** Folio legible y único, usado para evitar pedidos duplicados */
  codigo: string;
  clienteId: ID;
  canal: CanalPedido;
  especificaciones: EspecificacionesPedido;
  fechaEntrega: FechaISO;
  estado: EstadoPedido;
  costoTotal: number;
  montoPagado: number;
  saldoPendiente: number;
  estadoPago: EstadoPago;
  asignadoA?: ID;
  notas?: string;
}
