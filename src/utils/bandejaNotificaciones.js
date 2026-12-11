import { entregasPendientes, PREFIJO_ENTREGA } from './recordatorios';

export const BANDEJA_VACIA = { avisos: [], borradas: {} };

/** La bandeja contiene avisos que ya vencieron, no todos los pedidos futuros. */
export function generarAvisos(pedidos, ahora) {
  return entregasPendientes(pedidos).flatMap((pedido) => [60, 0].map((minutos) => {
    const entrega = Date.parse(pedido.fechaEntrega);
    const fecha = entrega - minutos * 60000;
    return {
      id: `${PREFIJO_ENTREGA}${pedido.id}:${entrega}:${minutos}`,
      pedidoId: pedido.id, codigo: pedido.codigo, fechaEntrega: pedido.fechaEntrega,
      fecha, minutos, leida: false,
    };
  }).filter((aviso) => aviso.fecha <= ahora && (!pedido.creadoEn || aviso.fecha >= Date.parse(pedido.creadoEn))));
}

export function fusionarAvisos(estado, nuevos) {
  const ids = new Set(estado.avisos.map((aviso) => aviso.id));
  const pendientes = nuevos.filter((aviso) => !ids.has(aviso.id) && !estado.borradas[aviso.id]);
  return pendientes.length ? { ...estado, avisos: [...pendientes, ...estado.avisos].sort((a, b) => b.fecha - a.fecha) } : estado;
}

export function borrarAvisos(estado, ids) {
  const borrar = new Set(ids);
  return {
    avisos: estado.avisos.filter((aviso) => !borrar.has(aviso.id)),
    borradas: { ...estado.borradas, ...Object.fromEntries(ids.map((id) => [id, true])) },
  };
}

export function restaurarAvisos(estado, avisos) {
  const borradas = { ...estado.borradas };
  for (const aviso of avisos) delete borradas[aviso.id];
  return fusionarAvisos({ ...estado, borradas }, avisos);
}

export function filtrarAvisos(avisos, filtro, busqueda, ahora) {
  const texto = busqueda.trim().toLocaleLowerCase();
  const hoy = new Date(ahora).toDateString();
  return avisos.filter((aviso) => (filtro !== 'Sin leer' || !aviso.leida)
    && (filtro !== 'Hoy' || new Date(aviso.fecha).toDateString() === hoy)
    && (!texto || `${aviso.codigo} ${aviso.minutos ? 'Entrega en una hora' : 'Hora de entrega'}`.toLocaleLowerCase().includes(texto)));
}
