import { crearUnaVez } from '../../compartido/operaciones.js';
import { conflicto, noEncontrado } from '../../http/errores.js';
import { opcional, telefono, texto, textoLargo, validar } from '../../http/validacion.js';
import { normalizarBusqueda } from '../../compartido/texto.js';

const REGLAS = {
  nombreCompleto: texto({ min: 2, max: 120 }),
  telefono: telefono(),
  ubicacion: opcional(texto({ max: 200 })),
  notas: opcional(textoLargo({ max: 500 })),
};

export function aClienteApi(fila) {
  return {
    id: fila.id,
    nombreCompleto: fila.nombre_completo,
    telefono: fila.telefono,
    ubicacion: fila.ubicacion,
    notas: fila.notas,
    pedidosActivos: fila.pedidos_activos,
    ultimaEntrega: fila.ultima_entrega,
    creadoEn: fila.creado_en,
    actualizadoEn: fila.actualizado_en,
  };
}

/** Reglas de negocio de clientes: teléfono único y no borrar clientes con historial. */
export function crearServicioClientes({ db, repositorio, reloj = () => new Date() }) {
  const obtenerFila = (id) => {
    const fila = repositorio.buscarPorId(id);
    if (!fila) throw noEncontrado('Cliente');
    return fila;
  };

  const exigirTelefonoLibre = (telefonoNuevo, idActual) => {
    const duenio = repositorio.idPorTelefono(telefonoNuevo);
    if (duenio && duenio !== idActual) throw conflicto('Ya existe un cliente con ese teléfono.');
  };

  return {
    listar({ busqueda, limite, desplazamiento }) {
      const termino = busqueda ? normalizarBusqueda(busqueda) : null;
      return {
        datos: repositorio.listar({ busqueda: termino, limite, desplazamiento }).map(aClienteApi),
        total: repositorio.contar({ busqueda: termino }),
      };
    },

    obtener: (id) => aClienteApi(obtenerFila(id)),

    crear(cuerpo, integrante, clave) {
      const datos = validar(cuerpo, REGLAS);
      const id = crearUnaVez(db, { integrante, ruta: 'clientes', clave, datos }, () => {
        exigirTelefonoLibre(datos.telefono);
        return repositorio.insertar({
          nombreCompleto: datos.nombreCompleto,
          nombreBusqueda: normalizarBusqueda(datos.nombreCompleto),
          telefono: datos.telefono,
          ubicacion: datos.ubicacion ?? null,
          notas: datos.notas ?? null,
          creadoPor: integrante.id,
          ahora: reloj().toISOString(),
        });
      });
      return aClienteApi(obtenerFila(id));
    },

    actualizar(id, cuerpo) {
      const actual = obtenerFila(id);
      const cambios = validar(cuerpo, REGLAS, { parcial: true });
      const nombreCompleto = cambios.nombreCompleto ?? actual.nombre_completo;
      const telefonoFinal = cambios.telefono ?? actual.telefono;
      exigirTelefonoLibre(telefonoFinal, id);
      repositorio.actualizar({
        id,
        nombreCompleto,
        nombreBusqueda: normalizarBusqueda(nombreCompleto),
        telefono: telefonoFinal,
        ubicacion: Object.hasOwn(cambios, 'ubicacion') ? cambios.ubicacion : actual.ubicacion,
        notas: Object.hasOwn(cambios, 'notas') ? cambios.notas : actual.notas,
        ahora: reloj().toISOString(),
      });
      return aClienteApi(obtenerFila(id));
    },

    eliminar(id) {
      obtenerFila(id);
      if (repositorio.tienePedidos(id)) {
        throw conflicto('El cliente tiene pedidos registrados; no se puede eliminar.');
      }
      repositorio.eliminar(id);
    },
  };
}
