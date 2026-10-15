import type { FechaISO, ID } from './comun';

export type MetodoPago = 'efectivo' | 'transferencia' | 'tarjeta';

/** liquidacion = pago del saldo restante */
export type TipoPago = 'anticipo' | 'abono' | 'liquidacion';

export type EstadoPago = 'pendiente' | 'parcial' | 'pagado';

export interface Pago {
  id: ID;
  pedidoId: ID;
  monto: number;
  metodo: MetodoPago;
  tipo: TipoPago;
  fechaPago: FechaISO;
  recibidoPor: ID;
  notas?: string;
}

export interface IngresoMensual {
  /** Formato "YYYY-MM" */
  mes: string;
  ingresoTotal: number;
  saldoPendiente: number;
  cantidadPedidos: number;
}
