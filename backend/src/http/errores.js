/** Error esperado que se traduce a una respuesta HTTP con `{ message, errores? }`. */
export class ErrorHttp extends Error {
  /**
   * @param {number} status
   * @param {string} message
   * @param {Record<string, string>} [errores] Mensajes por campo, solo para validaciones.
   */
  constructor(status, message, errores) {
    super(message);
    this.status = status;
    this.errores = errores;
  }
}

export const noEncontrado = (recurso) => new ErrorHttp(404, `${recurso} no encontrado.`);
export const conflicto = (message) => new ErrorHttp(409, message);
export const datosInvalidos = (errores) => new ErrorHttp(400, 'Revisa los datos enviados.', errores);

export function rutaNoEncontrada(_req, res) {
  res.status(404).json({ message: 'Ruta no encontrada.' });
}

// Express 5 envía aquí también los errores de funciones async.
export function manejadorErrores(error, _req, res, _next) {
  if (error instanceof ErrorHttp) {
    const cuerpo = { message: error.message };
    if (error.errores) cuerpo.errores = error.errores;
    return res.status(error.status).json(cuerpo);
  }
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'JSON inválido.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Solicitud demasiado grande.' });
  if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'La imagen supera el tamaño permitido.' });
  if (error.name === 'MulterError') return res.status(400).json({ message: 'Envía una sola imagen en el campo "imagen".' });
  // No imprimir error: podría incluir datos recibidos del cliente.
  return res.status(500).json({ message: 'No se pudo procesar la solicitud.' });
}
