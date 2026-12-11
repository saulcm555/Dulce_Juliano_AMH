const HORA = 60 * 60 * 1000;
export const PREFIJO_ENTREGA = 'entrega:';

/** Solo pedidos pendientes de entrega; las fechas ISO conservan su instante y zona. */
export function entregasPendientes(pedidos) {
  return pedidos.filter((p) => ['pendiente', 'en_proceso', 'listo'].includes(p.estado)
    && Number.isFinite(Date.parse(p.fechaEntrega)))
    .sort((a, b) => Date.parse(a.fechaEntrega) - Date.parse(b.fechaEntrega));
}

/** Hasta 60 avisos nativos (30 entregas), dejando margen al límite de iOS. Nunca avisa al guardar. */
export function planificarEntregas(pedidos, ahora = Date.now()) {
  return entregasPendientes(pedidos).filter((p) => Date.parse(p.fechaEntrega) > ahora).slice(0, 30)
    .flatMap((pedido) => [60, 0].map((minutos) => {
      const fecha = Date.parse(pedido.fechaEntrega) - minutos * HORA / 60;
      return {
        identifier: `${PREFIJO_ENTREGA}${pedido.id}:${Date.parse(pedido.fechaEntrega)}:${minutos}`,
        fecha, pedido, minutos,
      };
    }).filter((aviso) => aviso.fecha > ahora));
}
