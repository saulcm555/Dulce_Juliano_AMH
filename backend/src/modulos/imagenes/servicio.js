import { ErrorHttp, noEncontrado } from '../../http/errores.js';
import { detectarFormato } from './almacenamiento.js';

export const TIPOS_IMAGEN = ['referencia', 'comprobante'];

/** Foto de referencia del pastel y comprobante de pago de cada pedido (una de cada tipo). */
export function crearServicioImagenes({ db, pedidos, almacenamiento, reloj = () => new Date() }) {
  const pedidoExistente = (id) => {
    const pedido = pedidos.buscarPorId(id);
    if (!pedido) throw noEncontrado('Pedido');
    return pedido;
  };

  return {
    // El borrado SQL ya está confirmado. Un fallo de disco se reintenta al arrancar o al siguiente borrado.
    async limpiarPendientes() {
      for (const { nombre } of db.prepare('SELECT nombre FROM archivos_pendientes').all()) {
        try {
          await almacenamiento.eliminar(nombre);
          db.prepare('DELETE FROM archivos_pendientes WHERE nombre=?').run(nombre);
        } catch {
          console.warn('Quedó una imagen pendiente de limpieza.');
        }
      }
    },

    /** Escribe el archivo nuevo antes de tocar la base y borra el anterior solo al final. */
    async reemplazar(pedidoId, tipo, archivo) {
      pedidoExistente(pedidoId);
      if (!archivo?.buffer?.length) throw new ErrorHttp(400, 'Adjunta una imagen en el campo "imagen".');
      const formato = detectarFormato(archivo.buffer);
      if (!formato) throw new ErrorHttp(415, 'Formato no admitido. Usa JPG, PNG o WEBP.');
      const nombre = await almacenamiento.guardar(archivo.buffer, formato);
      let anterior;
      try {
        anterior = pedidoExistente(pedidoId)[`imagen_${tipo}`];
        pedidos.asignarImagen(pedidoId, tipo, nombre, reloj().toISOString());
      } catch (error) {
        await almacenamiento.eliminar(nombre);
        throw error;
      }
      await almacenamiento.eliminar(anterior);
    },

    obtener(pedidoId, tipo) {
      const nombre = pedidoExistente(pedidoId)[`imagen_${tipo}`];
      if (!nombre) throw noEncontrado('Imagen');
      return { ruta: almacenamiento.ruta(nombre), mime: almacenamiento.mime(nombre) };
    },

    async quitar(pedidoId, tipo) {
      const nombre = pedidoExistente(pedidoId)[`imagen_${tipo}`];
      if (!nombre) throw noEncontrado('Imagen');
      pedidos.asignarImagen(pedidoId, tipo, null, reloj().toISOString());
      await almacenamiento.eliminar(nombre);
    },
  };
}
