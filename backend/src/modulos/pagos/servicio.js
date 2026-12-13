import { crearUnaVez } from '../../compartido/operaciones.js';
import { esFinal, METODOS_PAGO } from '../../compartido/estados.js';
import { transaccion } from '../../database.js';
import { conflicto, datosInvalidos, noEncontrado } from '../../http/errores.js';
import {
  centavosADolares, enumeracion, fechaHora, montoEnCentavos, opcional, texto, textoLargo, validar,
} from '../../http/validacion.js';

// Margen por relojes desfasados entre el teléfono y el servidor.
const TOLERANCIA_FUTURO_MS = 5 * 60 * 1000;

const REGLAS_ANULACION = { motivo: texto({ min: 3, max: 300 }) };

export const REGLAS_PAGO = {
  monto: montoEnCentavos(),
  metodo: enumeracion(METODOS_PAGO),
  fechaPago: opcional(fechaHora()),
  notas: opcional(textoLargo({ max: 300 })),
};

/**
 * El tipo no se guarda: se deduce del orden de los pagos vigentes. El primero es anticipo,
 * el que completa el costo es liquidación y el resto abonos. Un pago anulado no tiene tipo
 * y no cuenta, así los demás se reclasifican solos.
 */
function conTipo(filas, costoTotalCentavos) {
  let acumulado = 0;
  let vigentes = 0;
  return filas.map((fila) => {
    let tipo = null;
    if (!fila.anulado_en) {
      acumulado += fila.monto_centavos;
      tipo = acumulado >= costoTotalCentavos ? 'liquidacion' : vigentes === 0 ? 'anticipo' : 'abono';
      vigentes += 1;
    }
    return {
      id: fila.id,
      pedidoId: fila.pedido_id,
      monto: centavosADolares(fila.monto_centavos),
      metodo: fila.metodo,
      tipo,
      fechaPago: fila.fecha_pago,
      notas: fila.notas,
      recibidoPor: { id: fila.recibido_por, nombre: fila.recibido_por_nombre },
      anulacion: fila.anulado_en
        ? { fecha: fila.anulado_en, motivo: fila.motivo_anulacion, anuladoPor: { id: fila.anulado_por, nombre: fila.anulado_por_nombre } }
        : null,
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

    registrar(pedidoId, cuerpo, integrante, clave) {
      const datos = validar(cuerpo, REGLAS_PAGO);
      const id = crearUnaVez(db, { integrante, ruta: `pedidos/${pedidoId}/pagos`, clave, datos },
        () => registrarSinTransaccion(pedidoExistente(pedidoId), datos, integrante));
      return listar(pedidoId).find((pago) => pago.id === id);
    },

    /** Anula un pago registrado por error. El pago se conserva para auditoría y deja de sumar. */
    anular(pedidoId, pagoId, cuerpo, integrante) {
      const { motivo } = validar(cuerpo, REGLAS_ANULACION);
      transaccion(db, () => {
        const pedido = pedidoExistente(pedidoId);
        const pago = repositorio.buscar(pagoId, pedidoId);
        if (!pago) throw noEncontrado('Pago');
        if (pago.anulado_en) throw conflicto('El pago ya estaba anulado.');
        if (esFinal(pedido.estado)) throw conflicto(`No se pueden anular pagos de un pedido ${pedido.estado}.`);
        repositorio.anular({ id: pagoId, motivo, anuladoPor: integrante.id, ahora: reloj().toISOString() });
      });
      return listar(pedidoId).find((pago) => pago.id === pagoId);
    },
  };
}
