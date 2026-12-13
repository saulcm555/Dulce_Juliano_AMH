import { soloAdministracion } from '../../http/autenticacion.js';
import { Router } from 'express';
import { idDeRuta, opcional, paginacion, texto, validar } from '../../http/validacion.js';

/** Capa HTTP: traduce la petición a llamadas del servicio y elige el código de estado. */
export function rutasClientes(servicio) {
  const router = Router();

  router.get('/', (req, res) => {
    const { pagina, limite, desplazamiento } = paginacion(req.query);
    const { busqueda } = validar({ busqueda: req.query.busqueda }, { busqueda: opcional(texto({ max: 100 })) });
    const { datos, total } = servicio.listar({ busqueda, limite, desplazamiento });
    res.json({ datos, paginacion: { pagina, limite, total } });
  });

  router.post('/', (req, res) => {
    const cliente = servicio.crear(req.body, req.integrante, req.get('Idempotency-Key'));
    res.status(201).location(`/clientes/${cliente.id}`).json(cliente);
  });

  router.get('/:id', (req, res) => res.json(servicio.obtener(idDeRuta(req.params.id, 'cliente'))));
  router.patch('/:id', (req, res) => res.json(servicio.actualizar(idDeRuta(req.params.id, 'cliente'), req.body)));
  router.delete('/:id', soloAdministracion, (req, res) => {
    servicio.eliminar(idDeRuta(req.params.id, 'cliente'));
    res.status(204).end();
  });

  return router;
}
