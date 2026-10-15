import type { CamposAuditoria, FechaISO, ID } from './comun';
import type { EstadoPago } from './pago';

export type EstadoPedido = 'pendiente' | 'en_proceso' | 'listo' | 'entregado' | 'cancelado';

export type CanalPedido = 'presencial' | 'whatsapp';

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
  codigo: string;
  clienteId: ID;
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
