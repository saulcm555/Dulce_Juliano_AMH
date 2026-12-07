import { esFinal, METODOS_PAGO } from '../../compartido/estados.js';
import { transaccion } from '../../database.js';
import { conflicto, datosInvalidos, noEncontrado } from '../../http/errores.js';
import { centavosADolares, enumeracion, fechaHora, montoEnCentavos, opcional, textoLargo, validar } from '../../http/validacion.js';

// Margen por relojes desfasados entre el teléfono y el servidor.
const TOLERANCIA_FUTURO_MS = 5 * 60 * 1000;

export const REGLAS_PAGO = {
  monto: montoEnCentavos(),
  metodo: enumeracion(METODOS_PAGO),
  fechaPago: opcional(fechaHora()),
  notas: opcional(textoLargo({ max: 300 })),
};

/**
 * El tipo no se guarda: se deduce del orden. El primero es anticipo, el que completa el
 * costo es liquidación y el resto abonos. Así sigue siendo correcto si se borra un pago.
 */
function conTipo(filas, costoTotalCentavos) {
  let acumulado = 0;
  return filas.map((fila, indice) => {
    acumulado += fila.monto_centavos;
    const tipo = acumulado >= costoTotalCentavos ? 'liquidacion' : indice === 0 ? 'anticipo' : 'abono';
    return {
      id: fila.id,
      pedidoId: fila.pedido_id,
      monto: centavosADolares(fila.monto_centavos),
      metodo: fila.metodo,
      tipo,
      fechaPago: fila.fecha_pago,
      notas: fila.notas,
      recibidoPor: { id: fila.recibido_por, nombre: fila.recibido_por_nombre },
    };
  });
}

export function crearServicioPagos({ db, repositorio, pedidos, reloj = () => new Date() }) {
  const pedidoExistente = (pedidoId) => {
    const pedido = pedidos.buscarPorId(pedidoId);
    if (!pedido) throw noEncontrado('Pedido');
    return pedido;
  };

  /** Valida y guarda un pago. Debe llamarse dentro de una transacción. */
  function registrarSinTransaccion(pedido, datos, integrante) {
    if (esFinal(pedido.estado)) throw conflicto(`No se pueden registrar pagos en un pedido ${pedido.estado}.`);
    if (datos.monto > pedido.saldo_centavos) {
      throw conflicto(`El pago supera el saldo pendiente de $${centavosADolares(pedido.saldo_centavos).toFixed(2)}.`);
    }
    const ahora = reloj();
    if (datos.fechaPago && Date.parse(datos.fechaPago) > ahora.getTime() + TOLERANCIA_FUTURO_MS) {
      throw datosInvalidos({ fechaPago: 'La fecha del pago no puede estar en el futuro.' });
    }
    return repositorio.insertar({
      pedidoId: pedido.id,
      montoCentavos: datos.monto,
      metodo: datos.metodo,
      fechaPago: datos.fechaPago ?? ahora.toISOString(),
      notas: datos.notas ?? null,
      recibidoPor: integrante.id,
      ahora: ahora.toISOString(),
    });
  }

  const listar = (pedidoId) => {
    const pedido = pedidoExistente(pedidoId);
    return conTipo(repositorio.listarDePedido(pedidoId), pedido.costo_total_centavos);
  };

  return {
    listar,
    registrarSinTransaccion,

    registrar(pedidoId, cuerpo, integrante) {
      const datos = validar(cuerpo, REGLAS_PAGO);
      const id = transaccion(db, () => registrarSinTransaccion(pedidoExistente(pedidoId), datos, integrante));
      return listar(pedidoId).find((pago) => pago.id === id);
    },

    eliminar(pedidoId, pagoId) {
      transaccion(db, () => {
        const pedido = pedidoExistente(pedidoId);
        if (!repositorio.buscar(pagoId, pedidoId)) throw noEncontrado('Pago');
        if (esFinal(pedido.estado)) throw conflicto(`No se pueden modificar pagos de un pedido ${pedido.estado}.`);
        repositorio.eliminar(pagoId);
      });
    },
  };
}
