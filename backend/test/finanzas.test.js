import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { iniciarEntorno } from './apoyo.js';

let entorno;
beforeEach(async () => { entorno = await iniciarEntorno(); });
afterEach(() => entorno.cerrar());

const pagar = (pedido, monto, fechaPago) => entorno.api('POST', `/pedidos/${pedido}/pagos`, { monto, metodo: 'efectivo', fechaPago });

describe('resumen financiero', () => {
  it('sin datos devuelve ceros y los meses pedidos', async () => {
    const { status, body } = await entorno.api('GET', '/finanzas/resumen?meses=3');
    assert.equal(status, 200);
    assert.deepEqual(body, {
      mesActual: '2026-12', cobradoMesActual: 0, saldoPendiente: 0, pedidosActivos: 0, pedidosConSaldo: 0,
      ingresosMensuales: [
        { mes: '2026-10', ingresoTotal: 0, cantidadPagos: 0 },
        { mes: '2026-11', ingresoTotal: 0, cantidadPagos: 0 },
        { mes: '2026-12', ingresoTotal: 0, cantidadPagos: 0 },
      ],
    });
  });

  it('agrupa pagos por mes con la hora de Ecuador y suma saldos activos', async () => {
    await entorno.crearPedido({ costoTotal: 100 });
    await entorno.crearPedido({ costoTotal: 30 });
    await entorno.crearPedido({ costoTotal: 80 });
    await pagar(1, 20, '2026-11-30T21:00:00-05:00'); // 1 de diciembre en UTC, pero noviembre en Ecuador
    await pagar(1, 30, '2026-12-05T10:00:00-05:00');
    await pagar(2, 25, '2026-12-06T10:00:00-05:00');
    await pagar(3, 10, '2026-10-15T10:00:00-05:00');
    await entorno.api('PATCH', '/pedidos/3/estado', { estado: 'cancelado' });
    await pagar(2, 5, '2026-12-06T11:00:00-05:00');
    await entorno.api('POST', '/pedidos/2/pagos/5/anulacion', { motivo: 'Registrado dos veces' });

    const { body } = await entorno.api('GET', '/finanzas/resumen?meses=2');
    assert.equal(body.cobradoMesActual, 55);
    assert.equal(body.saldoPendiente, 55, 'pedidos 1 (50) y 2 (5, por el pago anulado); el cancelado no cuenta');
    assert.equal(body.pedidosActivos, 2);
    assert.equal(body.pedidosConSaldo, 2);
    assert.deepEqual(body.ingresosMensuales, [
      { mes: '2026-11', ingresoTotal: 20, cantidadPagos: 1 },
      { mes: '2026-12', ingresoTotal: 55, cantidadPagos: 2 },
    ], 'el pago de octubre queda fuera del rango y el anulado no cuenta');
  });

  it('cruza el cambio de año y valida el parámetro meses', async () => {
    entorno.ahora = '2027-01-15T15:00:00.000Z';
    const { body } = await entorno.api('GET', '/finanzas/resumen?meses=2');
    assert.deepEqual(body.ingresosMensuales.map((m) => m.mes), ['2026-12', '2027-01']);
    assert.equal((await entorno.api('GET', '/finanzas/resumen')).body.ingresosMensuales.length, 6);
    for (const meses of ['0', '25', 'x']) {
      assert.equal((await entorno.api('GET', `/finanzas/resumen?meses=${meses}`)).status, 400);
    }
  });
});
