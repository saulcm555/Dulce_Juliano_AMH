import { crearUnaVez } from '../../compartido/operaciones.js';
import { ESTADOS_PAGO, ESTADOS_PEDIDO, esFinal, METODOS_PAGO, TRANSICIONES } from '../../compartido/estados.js';
import { normalizarBusqueda } from '../../compartido/texto.js';
import { transaccion } from '../../database.js';
import { conflicto, datosInvalidos, ErrorHttp, noEncontrado } from '../../http/errores.js';
import {
  centavosADolares, entero, enumeracion, fechaHora, montoEnCentavos, opcional, texto, textoLargo, validar,
} from '../../http/validacion.js';

const PREFIJO_CODIGO = 'DJ-';
const BASE_CODIGO = 1000;

const REGLAS_PEDIDO = {
  clienteId: entero({ min: 1, max: Number.MAX_SAFE_INTEGER }),
  tipoProducto: texto({ max: 60 }),
  sabor: texto({ max: 60 }),
  relleno: opcional(texto({ max: 60 })),
  porciones: entero({ min: 1, max: 1000 }),
  diseno: textoLargo({ max: 500 }),
  fechaEntrega: fechaHora(),
  costoTotal: montoEnCentavos(),
  notas: opcional(textoLargo({ max: 500 })),
};

const REGLAS_ANTICIPO = { monto: montoEnCentavos(), metodo: enumeracion(METODOS_PAGO) };

/** Valida el anticipo opcional y nombra sus errores como "anticipo.monto" para la app. */
function validarAnticipo(valor) {
  if (valor === undefined || valor === null) return null;
  try {
    return validar(valor, REGLAS_ANTICIPO);
  } catch (error) {
    if (!(error instanceof ErrorHttp) || !error.errores) throw error;
    const errores = Object.fromEntries(Object.entries(error.errores).map(([campo, m]) => [`anticipo.${campo}`, m]));
    throw datosInvalidos(errores);
  }
}

/** El código visible (DJ-1001) se deriva del id: no hay que mantener un contador aparte. */
export const codigoDePedido = (id) => `${PREFIJO_CODIGO}${BASE_CODIGO + id}`;
const idDeCodigo = (texto) => {
  const coincidencia = /^dj-?(\d{4,15})$/i.exec(texto.replace(/\s/g, ''));
  const id = coincidencia ? Number(coincidencia[1]) - BASE_CODIGO : null;
  return id && id > 0 ? id : null;
};

const urlImagen = (fila, tipo) => (fila[`imagen_${tipo}`] ? `/pedidos/${fila.id}/imagenes/${tipo}` : null);

export function aPedidoApi(fila) {
  return {
    id: fila.id,
    codigo: codigoDePedido(fila.id),
    revision: fila.revision,
    cliente: { id: fila.cliente_id, nombreCompleto: fila.cliente_nombre, telefono: fila.cliente_telefono },
    especificaciones: {
      tipoProducto: fila.tipo_producto,
      sabor: fila.sabor,
      relleno: fila.relleno,
      porciones: fila.porciones,
      diseno: fila.diseno,
    },
    fechaEntrega: fila.fecha_entrega,
    estado: fila.estado,
    costoTotal: centavosADolares(fila.costo_total_centavos),
    montoPagado: centavosADolares(fila.pagado_centavos),
    saldoPendiente: centavosADolares(fila.saldo_centavos),
    estadoPago: fila.estado_pago,
    notas: fila.notas,
    imagenes: { referencia: urlImagen(fila, 'referencia'), comprobante: urlImagen(fila, 'comprobante') },
    registradoPor: { id: fila.creado_por, nombre: fila.creado_por_nombre },
    creadoEn: fila.creado_en,
    actualizadoEn: fila.actualizado_en,
  };
}

/** Convierte los nombres de la API a los del repositorio (costoTotal → costoTotalCentavos). */
const aColumnas = ({ costoTotal, ...resto }) =>
  (costoTotal === undefined ? resto : { ...resto, costoTotalCentavos: costoTotal });

/** Filtros de GET /pedidos. Acepta estado=pendiente,listo para varios estados a la vez. */
export function validarFiltros(query) {
  const filtros = validar(
    {
      estado: query.estado, estadoPago: query.estadoPago, clienteId: query.clienteId,
      desde: query.desde, hasta: query.hasta, busqueda: query.busqueda, orden: query.orden,
    },
    {
      estado: opcional((valor) => {
        if (typeof valor !== 'string') return enumeracion(ESTADOS_PEDIDO)(valor);
        return [...new Set(valor.split(',').map((estado) => enumeracion(ESTADOS_PEDIDO)(estado.trim())))];
      }),
      estadoPago: opcional(enumeracion(ESTADOS_PAGO)),
      clienteId: opcional((valor) => entero({ min: 1, max: Number.MAX_SAFE_INTEGER })(Number(valor))),
      desde: opcional(fechaHora()),
      hasta: opcional(fechaHora()),
      busqueda: opcional(texto({ max: 100 })),
      orden: opcional(enumeracion(['asc', 'desc'])),
    },
  );
  if (filtros.desde && filtros.hasta && filtros.desde >= filtros.hasta) {
    throw datosInvalidos({ hasta: 'Debe ser posterior a "desde".' });
  }
  const busqueda = filtros.busqueda ? normalizarBusqueda(filtros.busqueda) : null;
  return {
    filtros: {
      estados: filtros.estado, estadoPago: filtros.estadoPago, clienteId: filtros.clienteId,
      desde: filtros.desde, hasta: filtros.hasta, busqueda, idPorCodigo: busqueda ? idDeCodigo(busqueda) : null,
    },
    orden: filtros.orden ?? 'asc',
  };
}

export function crearServicioPedidos({ db, repositorio, pagos, reloj = () => new Date() }) {
  const obtenerFila = (id) => {
    const fila = repositorio.buscarPorId(id);
    if (!fila) throw noEncontrado('Pedido');
    return fila;
  };

  const comprobarRevision = (actual, revision) => {
    if (revision !== undefined && String(actual.revision) !== revision) {
      throw conflicto('El pedido cambió. Recarga el detalle antes de continuar.');
    }
  };

  const exigirFechaFutura = (fechaEntrega) => {
    if (Date.parse(fechaEntrega) <= reloj().getTime()) {
      throw datosInvalidos({ fechaEntrega: 'La fecha de entrega debe ser posterior al momento actual.' });
    }
  };

  const exigirCliente = (clienteId) => {
    if (!repositorio.existeCliente(clienteId)) throw datosInvalidos({ clienteId: 'El cliente no existe.' });
  };

  const detalle = (id) => ({ ...aPedidoApi(obtenerFila(id)), pagos: pagos.listar(id) });

  return {
    listar(filtros, opciones) {
      return {
        datos: repositorio.listar(filtros, opciones).map(aPedidoApi),
        total: repositorio.contar(filtros),
      };
    },

    obtener: detalle,

    /** Crea el pedido y, si llega, su anticipo en la misma transacción: o se guardan ambos o ninguno. */
    crear(cuerpo, integrante, clave) {
      const esObjeto = cuerpo !== null && typeof cuerpo === 'object' && !Array.isArray(cuerpo);
      const { anticipo: anticipoCrudo, ...resto } = esObjeto ? cuerpo : {};
      const datos = validar(esObjeto ? resto : cuerpo, REGLAS_PEDIDO);
      const anticipo = validarAnticipo(anticipoCrudo);
      const id = crearUnaVez(db, { integrante, ruta: 'pedidos', clave, datos: { ...datos, anticipo } }, () => {
        exigirFechaFutura(datos.fechaEntrega);
        exigirCliente(datos.clienteId);
        if (anticipo && anticipo.monto > datos.costoTotal) {
          throw datosInvalidos({ anticipo: 'El anticipo no puede superar el costo total.' });
        }
        const nuevoId = repositorio.insertar({
          ...aColumnas(datos),
          relleno: datos.relleno ?? null,
          notas: datos.notas ?? null,
          creadoPor: integrante.id,
          ahora: reloj().toISOString(),
        });
        if (anticipo) pagos.registrarSinTransaccion(repositorio.buscarPorId(nuevoId), anticipo, integrante);
        return nuevoId;
      });
      return detalle(id);
    },

    actualizar(id, cuerpo, revision) {
      const cambios = validar(cuerpo, REGLAS_PEDIDO, { parcial: true });
      transaccion(db, () => {
        const actual = obtenerFila(id);
        comprobarRevision(actual, revision);
        if (esFinal(actual.estado)) throw conflicto(`Un pedido ${actual.estado} ya no se puede editar.`);
        if (cambios.fechaEntrega && cambios.fechaEntrega !== actual.fecha_entrega) exigirFechaFutura(cambios.fechaEntrega);
        if (cambios.clienteId) exigirCliente(cambios.clienteId);
        if (cambios.costoTotal !== undefined && cambios.costoTotal < actual.pagado_centavos) {
          throw conflicto(`El costo no puede ser menor que lo ya pagado ($${centavosADolares(actual.pagado_centavos).toFixed(2)}).`);
        }
        repositorio.actualizar(id, aColumnas(cambios), reloj().toISOString());
      });
      return detalle(id);
    },

    eliminar(id, revision) {
      transaccion(db, () => {
        const actual = obtenerFila(id);
        comprobarRevision(actual, revision);
        if (esFinal(actual.estado)) throw conflicto('Los pedidos finalizados se conservan en el historial.');
        if (repositorio.tieneHistorial(id)) throw conflicto('El pedido tiene pagos registrados, incluso si se anularon.');
        repositorio.eliminar(actual);
      });
    },

    cambiarEstado(id, cuerpo) {
      const { estado } = validar(cuerpo, { estado: enumeracion(ESTADOS_PEDIDO) });
      transaccion(db, () => {
        const actual = obtenerFila(id);
        if (actual.estado === estado) return;
        if (!TRANSICIONES[actual.estado].includes(estado)) {
          throw conflicto(`No se puede pasar de "${actual.estado}" a "${estado}".`);
        }
        if (estado === 'entregado' && actual.saldo_centavos > 0) {
          throw conflicto('Registra el saldo pendiente antes de marcar el pedido como entregado.');
        }
        repositorio.cambiarEstado(id, estado, reloj().toISOString());
      });
      return detalle(id);
    },
  };
}
