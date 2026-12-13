import { soloAdministracion } from '../../http/autenticacion.js';
import { Router } from 'express';
import multer from 'multer';
import { datosInvalidos } from '../../http/errores.js';
import { idDeRuta } from '../../http/validacion.js';
import { TIPOS_IMAGEN } from './servicio.js';

export function rutasImagenes(servicio, { maxImagenBytes }) {
  const router = Router();
  // En memoria: la imagen se valida antes de escribir nada en disco.
  const recibirImagen = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxImagenBytes, files: 1, fields: 0, parts: 1 },
  }).single('imagen');

  const parametros = (req) => {
    const id = idDeRuta(req.params.id, 'pedido');
    if (!TIPOS_IMAGEN.includes(req.params.tipo)) throw datosInvalidos({ tipo: `Valores permitidos: ${TIPOS_IMAGEN.join(', ')}.` });
    return [id, req.params.tipo];
  };

  router.put('/:id/imagenes/:tipo', recibirImagen, async (req, res) => {
    const [id, tipo] = parametros(req);
    await servicio.reemplazar(id, tipo, req.file);
    res.status(204).end();
  });

  router.get('/:id/imagenes/:tipo', (req, res, next) => {
    const { ruta, mime } = servicio.obtener(...parametros(req));
    res.set('Content-Security-Policy', "default-src 'none'");
    res.type(mime).sendFile(ruta, { cacheControl: false, dotfiles: 'deny' }, (error) => error && next(error));
  });

  router.delete('/:id/imagenes/:tipo', soloAdministracion, async (req, res) => {
    await servicio.quitar(...parametros(req));
    res.status(204).end();
  });

  return router;
}
