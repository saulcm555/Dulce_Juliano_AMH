import { soloAdministracion } from '../../http/autenticacion.js';
import { Router } from 'express';
import { idDeRuta, paginacion } from '../../http/validacion.js';
import { validarFiltros } from './servicio.js';

export function rutasPedidos({ pedidos, pagos, imagenes }) {
  const router = Router();
  const idPedido = (req) => idDeRuta(req.params.id, 'pedido');

  router.get('/', (req, res) => {
    const { pagina, limite, desplazamiento } = paginacion(req.query);
    const { filtros, orden } = validarFiltros(req.query);
    const { datos, total } = pedidos.listar(filtros, { limite, desplazamiento, orden });
    res.json({ datos, paginacion: { pagina, limite, total } });
  });

  router.post('/', (req, res) => {
    const pedido = pedidos.crear(req.body, req.integrante, req.get('Idempotency-Key'));
    res.status(201).location(`/pedidos/${pedido.id}`).json(pedido);
  });

  router.get('/:id', (req, res) => res.json(pedidos.obtener(idPedido(req))));
  router.patch('/:id', (req, res) => res.json(pedidos.actualizar(idPedido(req), req.body, req.get('X-Revision'))));
  router.delete('/:id', soloAdministracion, async (req, res) => {
    pedidos.eliminar(idPedido(req), req.get('X-Revision'));
    await imagenes.limpiarPendientes();
    res.status(204).end();
  });
  router.patch('/:id/estado', (req, res) => res.json(pedidos.cambiarEstado(idPedido(req), req.body)));

  router.get('/:id/pagos', (req, res) => res.json(pagos.listar(idPedido(req))));
  router.post('/:id/pagos', (req, res) => {
    const pago = pagos.registrar(idPedido(req), req.body, req.integrante, req.get('Idempotency-Key'));
    res.status(201).json(pago);
  });
  router.post('/:id/pagos/:pagoId/anulacion', soloAdministracion, (req, res) => {
    res.json(pagos.anular(idPedido(req), idDeRuta(req.params.pagoId, 'pago'), req.body, req.integrante));
  });

  return router;
}
