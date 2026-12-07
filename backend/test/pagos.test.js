import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { iniciarEntorno } from './apoyo.js';

let entorno;
beforeEach(async () => { entorno = await iniciarEntorno(); });
afterEach(() => entorno.cerrar());

describe('pagos', () => {
  it('registra abonos hasta liquidar y deduce el tipo de cada pago', async () => {
    await entorno.crearPedido({ costoTotal: 60 });
    const pagar = (monto, extra = {}) => entorno.api('POST', '/pedidos/1/pagos', { monto, metodo: 'transferencia', ...extra });
    const primero = await pagar(20, { notas: 'Comprobante por WhatsApp' });
    assert.equal(primero.status, 201);
    assert.deepEqual(
      { ...primero.body, id: undefined },
      { id: undefined, pedidoId: 1, monto: 20, metodo: 'transferencia', tipo: 'anticipo', fechaPago: '2026-12-07T15:00:00.000Z',
        notas: 'Comprobante por WhatsApp', recibidoPor: { id: 1, nombre: 'Enny' } },
    );
    await pagar(15.25);
    const exceso = await pagar(30);
    assert.equal(exceso.status, 409);
    assert.match(exceso.body.message, /24\.75/);
    await pagar(24.75);
    const lista = (await entorno.api('GET', '/pedidos/1/pagos')).body;
    assert.deepEqual(lista.map((p) => p.tipo), ['anticipo', 'abono', 'liquidacion']);
    const pedido = (await entorno.api('GET', '/pedidos/1')).body;
    assert.deepEqual([pedido.montoPagado, pedido.saldoPendiente, pedido.estadoPago], [60, 0, 'pagado']);
    assert.equal((await pagar(0.01)).status, 409, 'no se paga más de lo debido');
  });

  it('acepta una fecha de pago pasada pero no una futura', async () => {
    await entorno.crearPedido({ costoTotal: 60 });
    const pasado = await entorno.api('POST', '/pedidos/1/pagos', { monto: 10, metodo: 'efectivo', fechaPago: '2026-12-01T09:00:00-05:00' });
    assert.equal(pasado.body.fechaPago, '2026-12-01T14:00:00.000Z');
    const futuro = await entorno.api('POST', '/pedidos/1/pagos', { monto: 10, metodo: 'efectivo', fechaPago: '2026-12-08T09:00:00-05:00' });
    assert.equal(futuro.status, 400);
    assert.ok(futuro.body.errores.fechaPago);
  });

  it('valida el cuerpo y el pedido', async () => {
    await entorno.crearPedido();
    const invalido = await entorno.api('POST', '/pedidos/1/pagos', { monto: '10', metodo: 'cheque' });
    assert.deepEqual(Object.keys(invalido.body.errores).sort(), ['metodo', 'monto']);
    assert.equal((await entorno.api('POST', '/pedidos/99/pagos', { monto: 1, metodo: 'efectivo' })).status, 404);
    assert.equal((await entorno.api('GET', '/pedidos/99/pagos')).status, 404);
  });

  it('elimina un pago para corregir errores y recalcula el saldo', async () => {
    await entorno.crearPedido({ costoTotal: 50, anticipo: { monto: 50, metodo: 'efectivo' } });
    assert.equal((await entorno.api('DELETE', '/pedidos/1/pagos/99')).status, 404);
    assert.equal((await entorno.api('DELETE', '/pedidos/1/pagos/1')).status, 204);
    const pedido = (await entorno.api('GET', '/pedidos/1')).body;
    assert.deepEqual([pedido.saldoPendiente, pedido.estadoPago, pedido.pagos.length], [50, 'pendiente', 0]);
  });

  it('no registra ni borra pagos en pedidos cancelados o entregados', async () => {
    await entorno.crearPedido({ costoTotal: 50, anticipo: { monto: 10, metodo: 'efectivo' } });
    await entorno.api('PATCH', '/pedidos/1/estado', { estado: 'cancelado' });
    assert.equal((await entorno.api('POST', '/pedidos/1/pagos', { monto: 5, metodo: 'efectivo' })).status, 409);
    assert.equal((await entorno.api('DELETE', '/pedidos/1/pagos/1')).status, 409);
  });

  it('un pago no se puede borrar desde otro pedido', async () => {
    await entorno.crearPedido({ anticipo: { monto: 10, metodo: 'efectivo' } });
    await entorno.crearPedido();
    assert.equal((await entorno.api('DELETE', '/pedidos/2/pagos/1')).status, 404);
  });
});
